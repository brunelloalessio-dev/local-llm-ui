// Not a test file: the tool trial. Asks a real model the fixed questions of `cases.ts` with the system
// prompt and the tools the app offers (Web on, Calendar and Reminders open, one procedure saved), and
// says which tool it calls first. Nothing runs: only the first choice is judged.
// ! It turns the model on: ask before running it. `npm run prova-strumenti -- <model> [--think] [--out file.json] [--only <text>]`
import { writeFileSync } from 'node:fs'
import { unloadModel } from '../../src/main/ollama'
import { getSettings } from '../../src/main/store'
import { savePrompt } from '../../src/main/storage/prompts'
import { askTrial, trialSetup, type TrialSetup } from '../../src/main/modelTrial'
import { saveTrialProject } from '../trialProject'
import { TRIAL_CASES, TRIAL_PROCEDURE, type TrialCase } from '../../src/shared/toolTrial/cases'
import { grade, totals, type Verdict } from '../../src/shared/toolTrial/grade'

/**
 * One line of the table for a question.
 *
 * @param item - the question
 * @param verdict - how the model did
 * @param ms - how long it took
 * @returns the Markdown row
 */
function row(item: TrialCase, verdict: Verdict, ms: number): string {
  const mark = { right: 'giusto', acceptable: 'accettabile', wrong: 'SBAGLIATO' }[verdict.outcome]
  const args = verdict.argsOk === false ? ' (argomenti no)' : ''
  return `| ${item.question.slice(0, 60)} | ${verdict.best ?? '—'} | ${verdict.got ?? '—'} | ${mark}${args} | ${(ms / 1000).toFixed(1)} s |`
}

/** Runs every question, prints the table and the totals, then frees the model. */
async function main(): Promise<void> {
  const [model = 'qwen3.5:9b-mlx', ...rest] = process.argv.slice(2)
  const outAt = rest.indexOf('--out')
  const out = outAt >= 0 ? rest[outAt + 1] : undefined
  // --think asks with «Ragiona» on, as the button in the message box does.
  const think = rest.includes('--think')
  // --only <text> asks just the questions that contain the text, to redo a few after a change.
  const onlyAt = rest.indexOf('--only')
  const only = onlyAt >= 0 ? rest[onlyAt + 1] : undefined
  const cases = only ? TRIAL_CASES.filter((item) => item.question.includes(only)) : TRIAL_CASES
  const settings = { ...getSettings(), think, ollamaUrl: process.env.OLLAMA_URL ?? getSettings().ollamaUrl }
  savePrompt(TRIAL_PROCEDURE)
  saveTrialProject()
  // One reply for each kind of chat a question is asked in, made once: the tools do not change between questions.
  const setups = new Map<TrialSetup, ReturnType<typeof trialSetup>>()
  console.log(`Prova degli strumenti con ${model}${think ? ', Ragiona acceso' : ''}, ${cases.length} domande\n`)
  console.log('| Domanda | Atteso | Scelto | Esito | Tempo |\n| --- | --- | --- | --- | --- |')
  const results: { question: string; verdict: Verdict; ms: number; said: string; args: unknown }[] = []
  for (const item of cases) {
    // A 500 from Ollama (the model wrote a broken tool call) counts as a miss, not the end of the trial.
    const kind = item.setup ?? 'chat'
    if (!setups.has(kind)) setups.set(kind, trialSetup(settings, model, kind))
    const chat = setups.get(kind)!
    const { first, names, ms, said } = await askTrial(chat.settings, model, chat.system, chat.live, item).catch(
      (error: unknown) => ({
        first: null,
        names: [] as string[],
        ms: 0,
        said: String(error instanceof Error ? error.message : error).slice(0, 200)
      })
    )
    if (ms === 0 && said) console.log(`  ! Ollama: ${said}`)
    // ! An error from Ollama is a miss even if the question expected no tool: the answer never came.
    const graded = grade(item, first, names)
    const verdict: Verdict = ms === 0 && said ? { ...graded, outcome: 'wrong' } : graded
    results.push({ question: item.question, verdict, ms, said, args: first?.arguments })
    console.log(row(item, verdict, ms))
  }
  const count = totals(results.map((result) => result.verdict))
  console.log(
    `\nGiuste ${count.right}, accettabili ${count.acceptable}, sbagliate ${count.wrong} su ${cases.length}; argomenti sbagliati ${count.badArgs}.`
  )
  if (out) writeFileSync(out, JSON.stringify({ model, count, results }, null, 2))
  await unloadModel(settings, model).catch(() => undefined)
}

await main()

// Not a test file: the tool trial. Asks a real model the fixed questions of `cases.ts` with the system
// prompt and the tools the app offers (Web on, Calendar and Reminders open, one procedure saved), and
// says which tool it calls first. Nothing runs: only the first choice is judged.
// ! It turns the model on: ask before running it. `npm run prova-strumenti -- <model> [--out file.json]`
import { writeFileSync } from 'node:fs'
import { chatBody } from '../../src/main/ollamaStream'
import { unloadModel } from '../../src/main/ollama'
import { getSettings } from '../../src/main/store'
import { savePrompt } from '../../src/main/storage/prompts'
import { systemPrompt, timeNow } from '../../src/main/prompts'
import { startLive, type Live } from '../../src/main/reply/live'
import { replyTools } from '../../src/main/reply/toolList'
import type { PreparedTurn } from '../../src/main/reply/prepare'
import { namedInMessage, offerableProcedures, procedureHint } from '../../src/shared/procedureChoice'
import { toolCallsFromText } from '../../src/shared/toolCallText'
import type { ChatStart, Conversation, OllamaMessage, Settings } from '../../src/shared/types'
import { TRIAL_CASES, TRIAL_PROCEDURE, type TrialCase } from './cases'
import { grade, totals, type FirstCall, type Verdict } from './grade'

/**
 * A reply as the app builds it for a chat typed in the window, with Web on and the Calendar open.
 *
 * @param model - the model to ask
 * @returns the reply state the tool list reads
 */
function trialLive(model: string): Live {
  const request = { mode: 'chat', webSearch: true, model } as ChatStart
  const conversation = { id: 'trial', messages: [], transcript: [] } as unknown as Conversation
  const prepared = {
    draft: { traces: [] },
    turn: { role: 'user', content: '' },
    documents: []
  } as unknown as PreparedTurn
  const live = startLive(() => undefined, request, new AbortController(), conversation, { ...prepared, tools: true })
  return { ...live, calendar: null, reminders: null, events: true }
}

/**
 * The user turn as `prepareTurn` writes it: the hint for a named procedure, and the time at the end.
 *
 * @param question - what the person writes
 * @returns the message for the model
 */
function userTurn(question: string): OllamaMessage {
  const named = namedInMessage(offerableProcedures([TRIAL_PROCEDURE]), question)
  return { role: 'user', content: question + (named ? procedureHint(named) : ''), ora: timeNow() }
}

/**
 * Asks one question and returns the first call, read from the text too as the app does.
 *
 * @param settings - the server
 * @param model - the model
 * @param system - the system prompt
 * @param live - the reply, for the tools
 * @param item - the question
 * @returns the first call and how long it took
 */
async function ask(settings: Settings, model: string, system: string, live: Live, item: TrialCase) {
  const tools = replyTools(live, settings)
  const body = { ...chatBody(settings, model, system, [userTurn(item.question)], tools), stream: false }
  const started = Date.now()
  const response = await fetch(`${settings.ollamaUrl.replace(/\/+$/, '')}/api/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  })
  if (!response.ok) throw new Error(`Ollama: ${response.status} ${await response.text()}`)
  const data = (await response.json()) as {
    message?: { content?: string; tool_calls?: { function: { name: string; arguments: unknown } }[] }
  }
  const names = tools.map((tool) => tool.function.name)
  const calls = data.message?.tool_calls?.length
    ? data.message.tool_calls
    : (toolCallsFromText(data.message?.content ?? '', names) ?? [])
  const first: FirstCall = calls[0] ? { name: calls[0].function.name, arguments: calls[0].function.arguments } : null
  return { first, names, ms: Date.now() - started, said: (data.message?.content ?? '').slice(0, 300) }
}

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
  const settings = { ...getSettings(), ollamaUrl: process.env.OLLAMA_URL ?? getSettings().ollamaUrl }
  savePrompt(TRIAL_PROCEDURE)
  const live = trialLive(model)
  const system = systemPrompt('chat', true, '', undefined, undefined, false, true, false, settings.deepSearch)
  console.log(`Prova degli strumenti con ${model}, ${TRIAL_CASES.length} domande\n`)
  console.log('| Domanda | Atteso | Scelto | Esito | Tempo |\n| --- | --- | --- | --- | --- |')
  const results: { question: string; verdict: Verdict; ms: number; said: string; args: unknown }[] = []
  for (const item of TRIAL_CASES) {
    // A 500 from Ollama (the model wrote a broken tool call) counts as a miss, not the end of the trial.
    const { first, names, ms, said } = await ask(settings, model, system, live, item).catch((error: unknown) => ({
      first: null,
      names: [] as string[],
      ms: 0,
      said: String(error instanceof Error ? error.message : error).slice(0, 200)
    }))
    if (ms === 0 && said) console.log(`  ! Ollama: ${said}`)
    // ! An error from Ollama is a miss even if the question expected no tool: the answer never came.
    const graded = grade(item, first, names)
    const verdict: Verdict = ms === 0 && said ? { ...graded, outcome: 'wrong' } : graded
    results.push({ question: item.question, verdict, ms, said, args: first?.arguments })
    console.log(row(item, verdict, ms))
  }
  const count = totals(results.map((result) => result.verdict))
  console.log(
    `\nGiuste ${count.right}, accettabili ${count.acceptable}, sbagliate ${count.wrong} su ${TRIAL_CASES.length}; argomenti sbagliati ${count.badArgs}.`
  )
  if (out) writeFileSync(out, JSON.stringify({ model, count, results }, null, 2))
  await unloadModel(settings, model).catch(() => undefined)
}

await main()

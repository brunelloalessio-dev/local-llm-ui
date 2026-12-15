// Not a test file: the reading trial. It reads an invented long contract in parts, as a message with a long
// document does, and counts how many of the planted facts end up in the notes, with «Ragiona» off and on.
// ! It turns the model on and takes minutes: ask before running it.
// `npm run prova-lettura -- <model> [times]`
import { documentBudget } from '../../src/shared/documentParts'
import { readInParts } from '../../src/main/documentReader'
import { unloadModel } from '../../src/main/ollama'
import { getSettings } from '../../src/main/store'
import { longContract, NEEDLES, REQUEST } from './document'

/** @returns how many planted facts the notes contain, with the ones that are missing */
function found(notes: string): { count: number; missing: string[] } {
  const flat = notes.toLocaleLowerCase('it').replace(/[.\s]/g, '')
  const missing = NEEDLES.filter(
    (needle) => !needle.proof.some((word) => flat.includes(word.replace(/[.\s]/g, '')))
  ).map((needle) => needle.sentence.slice(0, 40))
  return { count: NEEDLES.length - missing.length, missing }
}

/** Reads the contract with each setting, `times` rounds, and prints the table. */
async function main(): Promise<void> {
  const [model = 'gemma4:26b-a4b-it-qat', times = '1'] = process.argv.slice(2)
  const base = { ...getSettings(), ollamaUrl: process.env.OLLAMA_URL ?? getSettings().ollamaUrl }
  const text = longContract()
  const budget = documentBudget(base.numCtx)
  console.log(`Prova di lettura con ${model}: ${text.length} caratteri, spazio ${budget}, ${NEEDLES.length} fatti\n`)
  console.log('| Ragiona | Trovati | Mancano | Tempo |\n| --- | --- | --- | --- |')
  for (let round = 0; round < Number(times); round += 1) {
    for (const think of [false, true]) {
      const started = Date.now()
      const notes = await readInParts(
        base,
        model,
        REQUEST,
        [{ nome: 'contratto.pdf', testo: text } as never],
        budget,
        new AbortController().signal,
        () => undefined,
        think
      )
      const result = found(notes)
      console.log(
        `| ${think ? 'acceso' : 'spento'} | ${result.count}/${NEEDLES.length} | ${result.missing.join('; ') || '—'} | ${((Date.now() - started) / 1000).toFixed(0)} s |`
      )
    }
  }
  await unloadModel(base, model).catch(() => undefined)
}

void main()

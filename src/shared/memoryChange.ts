/**
 * Changes to the «things to remember» note that the model proposes in a chat: lines to add, to
 * rewrite, to take away. The model only proposes: a card under the answer shows them and the note
 * changes when the person says yes. Every line the model names to change or remove must exist in
 * the note, so a wrong guess does nothing.
 */
import { MEMORY_CHANGES_MAX, MEMORY_LINE_MAX } from './limits'
import { noteLines } from './noteCleanup'
import { isObject, oneLine } from './validate'

/** The name of the tool the model calls. */
export const MEMORY_TOOL = 'proponi_memoria'

/** What is proposed for the note, as it is saved on the answer. */
export type MemoryChange = {
  /** Lines to add. */
  add: string[]
  /** Lines to rewrite: `from` is a line of the note as it is written now. */
  change: { from: string; to: string }[]
  /** Lines of the note to take away, as they are written now. */
  remove: string[]
}

/**
 * A line without bullet and case, to compare what the model wrote with what the note has.
 *
 * @param line - a line of the note, or what the model wrote
 */
const same = (line: string): string =>
  line
    .replace(/^[-*•]\s+/, '')
    .trim()
    .toLowerCase()

/**
 * Finds the line of the note the model means.
 *
 * @param lines - the lines of the note
 * @param wanted - what the model wrote
 * @returns the line as the note has it, or undefined
 */
const find = (lines: string[], wanted: string): string | undefined => lines.find((line) => same(line) === same(wanted))

/**
 * Reads what the model asked for, which is not trusted.
 *
 * @param args - the arguments of the call
 * @param note - the note as it is now
 * @returns the proposal, or why there is nothing to propose
 * @example memoryFromArgs({ togli: ['Vive a Roma'] }, 'Vive a Roma') // { memory: { add: [], change: [], remove: ['Vive a Roma'] } }
 */
export function memoryFromArgs(
  args: Record<string, unknown>,
  note: string
): { memory: MemoryChange } | { errore: string } {
  const lines = noteLines(note)
  /** The first changes of a list from outside, or an empty list. */
  const list = (value: unknown): unknown[] => (Array.isArray(value) ? value.slice(0, MEMORY_CHANGES_MAX) : [])
  const add = list(args.aggiungi)
    .map((item) => oneLine(item, MEMORY_LINE_MAX))
    .filter(
      (line, index, all) => line && !find(lines, line) && all.findIndex((other) => same(other) === same(line)) === index
    )
  const remove = list(args.togli)
    .map((item) => find(lines, oneLine(item, MEMORY_LINE_MAX)))
    .filter((line, index, all): line is string => Boolean(line) && all.indexOf(line) === index)
  const change: MemoryChange['change'] = []
  for (const item of list(args.cambia)) {
    if (!isObject(item)) continue
    const from = find(lines, oneLine(item.da, MEMORY_LINE_MAX))
    const to = oneLine(item.a, MEMORY_LINE_MAX)
    if (from && to && same(from) !== same(to) && !change.some((done) => done.from === from)) change.push({ from, to })
  }
  if (!add.length && !remove.length && !change.length)
    return {
      errore: 'niente da proporre: le righe da cambiare o togliere devono esistere nella nota, quelle da aggiungere no'
    }
  return { memory: { add, change, remove } }
}

/**
 * The note after the proposal is accepted. A line that is no longer there is skipped.
 *
 * @param note - the note as it is now
 * @param memory - the proposal
 * @returns the new note
 */
export function applyMemoryChange(note: string, memory: MemoryChange): string {
  let lines = noteLines(note)
  for (const { from, to } of memory.change) lines = lines.map((line) => (same(line) === same(from) ? to : line))
  lines = lines.filter((line) => !memory.remove.some((gone) => same(gone) === same(line)))
  for (const line of memory.add) if (!find(lines, line)) lines.push(line)
  return lines.join('\n')
}

/** The function offered to the model: it only proposes, the card under the answer decides. */
export const MEMORY_TOOL_DEF = {
  type: 'function' as const,
  function: {
    name: MEMORY_TOOL,
    description:
      'Propone di cambiare la nota «cose da ricordare» sull’utente: righe da aggiungere, da riscrivere o da togliere. Non cambia niente: l’utente vede una scheda e decide. Usalo solo per fatti stabili che l’utente ha detto di sé (o per correggere o togliere una riga ormai sbagliata), mai per fatti di notizie o pagine web.',
    parameters: {
      type: 'object',
      properties: {
        aggiungi: { type: 'array', items: { type: 'string' }, description: 'Righe nuove, brevi.' },
        cambia: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              da: { type: 'string', description: 'La riga della nota da riscrivere, come è scritta ora.' },
              a: { type: 'string', description: 'La riga nuova.' }
            },
            required: ['da', 'a']
          }
        },
        togli: {
          type: 'array',
          items: { type: 'string' },
          description: 'Righe della nota da togliere, come sono scritte ora.'
        }
      }
    }
  }
}

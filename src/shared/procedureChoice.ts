/**
 * The procedures the model may pick by itself: it sees their names and what they are for, and asks
 * for the instructions of one only when the request matches it. Logic only, with no Electron and no DOM.
 * ! A procedure is only text the person wrote: picking one runs nothing and changes nothing.
 */
import { PROCEDURES_OFFERED_MAX, PROMPT_NAME_MAX } from './limits'
import { oneLine } from './validate'
import type { SavedPrompt } from './prompts'
import { searchWords } from './memorySearch'

/** The name of the tool the model calls. */
export const PROCEDURE_TOOL = 'segui_procedura'

/**
 * The procedures that can be offered: only those with a line saying what they are for, since the
 * model chooses from that line. Sorted by name, so the list (and the model's cache) stays the same
 * from one message to the next.
 *
 * @param prompts - the whole library of the person
 * @returns at most `PROCEDURES_OFFERED_MAX` procedures
 * @example offerableProcedures([{ id: '1', nome: 'Mese', testo: '1. Leggi', procedure: true, description: 'Chiude il mese' }])
 */
export function offerableProcedures(prompts: SavedPrompt[]): SavedPrompt[] {
  return prompts
    .filter((item) => item.procedure && item.description?.trim())
    .sort((a, b) => a.nome.localeCompare(b.nome))
    .slice(0, PROCEDURES_OFFERED_MAX)
}

/**
 * The description of the tool, with one line per procedure.
 *
 * @param procedures - what `offerableProcedures` gave
 * @returns the text the model reads
 */
export function procedureToolDescription(procedures: SavedPrompt[]): string {
  const list = procedures.map((item) => `- «${item.nome}»: ${item.description}`).join('\n')
  return (
    'Apre una procedura scritta dall’utente: ricevi i suoi passi e li segui per rispondere. ' +
    'Se la richiesta corrisponde a una di queste, chiamalo per primo, prima di ogni altro strumento e prima di scrivere; ' +
    'se non corrisponde a nessuna, non chiamarlo.\n' +
    list
  )
}

/**
 * Finds the procedure the model named. Case, quotes and spaces at the ends do not matter.
 *
 * @param procedures - the procedures offered
 * @param name - what the model wrote
 * @returns the procedure, or undefined if none has that name
 * @example procedureNamed(list, ' «mese» ')
 */
export function procedureNamed(procedures: SavedPrompt[], name: unknown): SavedPrompt | undefined {
  const wanted = oneLine(name, PROMPT_NAME_MAX)
    .replace(/^[«"'“]+|[»"'”]+$/g, '')
    .trim()
    .toLowerCase()
  if (!wanted) return undefined
  return procedures.find((item) => item.nome.trim().toLowerCase() === wanted)
}

/**
 * The procedure whose name the message clearly mentions: every word of its name (three letters or
 * more, accents and case aside) is in the message. Small models rarely open a procedure by themselves,
 * so the message gets a line pointing to it; the model still decides.
 *
 * @param procedures - the procedures offered
 * @param text - what the person wrote
 * @returns the procedure, or undefined when none or more than one fit
 * @example namedInMessage([month], 'Mi fai la chiusura del mese?') // month
 */
export function namedInMessage(procedures: SavedPrompt[], text: string): SavedPrompt | undefined {
  const words = new Set(searchWords(text))
  const fitting = procedures.filter((item) => {
    const name = searchWords(item.nome)
    return name.length > 0 && name.every((word) => words.has(word))
  })
  return fitting.length === 1 ? fitting[0] : undefined
}

/**
 * The line added at the end of the message for the model only, when a procedure is named in it.
 *
 * @param procedure - the procedure
 * @returns the text to append, starting with a blank line
 */
export const procedureHint = (procedure: SavedPrompt): string =>
  `\n\n[La richiesta sembra la procedura «${procedure.nome}» dell’utente: aprila con ${PROCEDURE_TOOL} prima di tutto, se è quella giusta.]`

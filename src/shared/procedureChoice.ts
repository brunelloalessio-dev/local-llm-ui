/**
 * The procedures the model may pick by itself: it sees their names and what they are for, and asks
 * for the instructions of one only when the request matches it. Logic only, with no Electron and no DOM.
 * ! A procedure is only text the person wrote: picking one runs nothing and changes nothing.
 */
import { PROCEDURES_OFFERED_MAX } from './limits'
import type { SavedPrompt } from './prompts'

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
    'Chiamalo prima di rispondere, solo se la richiesta corrisponde chiaramente a una di queste; altrimenti rispondi come sempre.\n' +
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
  if (typeof name !== 'string') return undefined
  const wanted = name
    .trim()
    .replace(/^[«"'“]+|[»"'”]+$/g, '')
    .trim()
    .toLowerCase()
  if (!wanted) return undefined
  return procedures.find((item) => item.nome.trim().toLowerCase() === wanted)
}

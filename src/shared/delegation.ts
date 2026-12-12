/**
 * A task the model hands to a helper: the helper searches and reads in a context of its own and
 * only a short summary comes back, so the long pages never fill the chat. It needs Web on and
 * writes nothing: the steps it took are shown above the answer like any other search.
 */
import { DELEGATE_ANSWER_MAX, DELEGATE_TASK_MAX } from './limits'
import { cutText, trimmedText } from './validate'

/** The name of the tool the model calls. */
export const DELEGATE_TOOL = 'delega'

/**
 * Reads what the model asked for, which is not trusted.
 *
 * @param args - the arguments of the call
 * @returns the task for the helper, or why it was refused
 * @example delegationFromArgs({ compito: ' Confronta i prezzi ' }) // { task: 'Confronta i prezzi' }
 */
export function delegationFromArgs(args: Record<string, unknown>): { task: string } | { errore: string } {
  const task = trimmedText(args.compito, DELEGATE_TASK_MAX)
  return task ? { task } : { errore: 'compito manca: scrivi cosa deve cercare o leggere l’aiuto' }
}

/**
 * Cuts the helper's summary to what the chat can hold.
 *
 * @param text - what the helper wrote
 * @returns the summary, never longer than `DELEGATE_ANSWER_MAX`
 */
export const delegationSummary = (text: string): string => cutText(text.trim(), DELEGATE_ANSWER_MAX)

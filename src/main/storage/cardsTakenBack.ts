// The cards Fioca drew by itself on an answer that is about to be written again («Riprova», «Più corto»): they go on the
// new one as they were. ! A warranty already in a project must not be offered again: a second click would add it twice.
import type { UiMessage } from '../../shared/types'

type Cards = Pick<
  UiMessage,
  'listProposal' | 'warranty' | 'bills' | 'paper' | 'contract' | 'photoTable' | 'minutes' | 'exercise' | 'bundle'
>

/** The cards of the last turn taken back in each chat, with the message they answered. For this run only. */
const taken = new Map<string, Cards & { text: string; photo?: string }>()

/**
 * Remembers the cards of an answer that is being taken back.
 *
 * @param chatId - the chat
 * @param text - the message it answered
 * @param answers - what came after that message
 * @param photo - its first photo: «Cosa mi è arrivato?» is the same words for every paper
 */
export function noteCards(chatId: string, text: string, answers: UiMessage[], photo?: string): void {
  const last = answers.filter((message) => message.role === 'assistant').at(-1)
  const { listProposal, warranty, bills, paper, contract, photoTable, minutes, exercise, bundle } = last ?? {}
  if (listProposal || warranty || bills || paper || contract || photoTable || minutes || exercise || bundle)
    taken.set(chatId, {
      text,
      photo,
      listProposal,
      warranty,
      bills,
      paper,
      contract,
      photoTable,
      minutes,
      exercise,
      bundle
    })
  else taken.delete(chatId)
}

/**
 * The cards of the answer this one takes the place of. A message that was changed starts from nothing.
 *
 * @param chatId - the chat
 * @param text - the message being answered
 * @param photo - its first photo
 * @returns the cards, none when there were none
 */
export function cardsOfBefore(chatId: string, text: string, photo?: string): Cards {
  const found = taken.get(chatId)
  if (found?.text.trim() !== text.trim() || found.photo !== photo) return {}
  const { listProposal, warranty, bills, paper, contract, photoTable, minutes, exercise, bundle } = found
  return { listProposal, warranty, bills, paper, contract, photoTable, minutes, exercise, bundle }
}

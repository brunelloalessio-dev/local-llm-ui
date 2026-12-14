/**
 * Study cards: questions and answers the model draws from an attached document, studied one at a
 * time under the answer. Nothing leaves the chat; how the person did is not saved.
 */
import { STUDY_CARDS_MAX, STUDY_TEXT_MAX } from './limits'
import { isObject, oneLine, trimmedText } from './validate'

/** The name of the tool the model calls. */
export const STUDY_TOOL = 'schede_di_studio'

/** One card. ! Saved on the message: the names do not change. */
export type StudyCard = { question: string; answer: string }

/** Fewest cards worth a deck. */
const STUDY_CARDS_MIN = 2

/**
 * Reads what the model passed to the tool: a list of questions with their answers.
 * Cards with an empty side are dropped, and the list is cut at `STUDY_CARDS_MAX`.
 *
 * @param args - the arguments of the call, not trusted
 * @returns the cards, or the reason they cannot be used, which goes back to the model
 * @example studyFromArgs({ schede: [{ domanda: 'PIL?', risposta: 'Il valore…' }, …] }).cards.length // 2
 */
export function studyFromArgs(args: Record<string, unknown>): { cards: StudyCard[] } | { errore: string } {
  const list = Array.isArray(args.schede) ? args.schede : []
  const cards = list
    .filter(isObject)
    .map((item) => ({
      question: oneLine(item.domanda, STUDY_TEXT_MAX),
      answer: trimmedText(item.risposta, STUDY_TEXT_MAX)
    }))
    .filter((card) => card.question && card.answer)
    .slice(0, STUDY_CARDS_MAX)
  if (cards.length < STUDY_CARDS_MIN)
    return { errore: `Servono almeno ${STUDY_CARDS_MIN} schede, ognuna con domanda e risposta.` }
  return { cards }
}

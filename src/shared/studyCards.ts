/**
 * Study cards: questions and answers the model draws from an attached document, studied one at a
 * time under the answer. Nothing leaves the chat. Which ones were missed stays on the message,
 * so a later day can offer those again, and the copies keep them.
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

/**
 * The cards saved on a message. Empty sides are dropped.
 *
 * @param value - what was stored, not trusted
 * @returns the cards, or nothing when there is no deck
 */
export function studyCardsFrom(value: unknown): StudyCard[] | undefined {
  if (!Array.isArray(value)) return undefined
  const cards = value
    .filter(isObject)
    .map((item) => ({
      question: oneLine(item.question, STUDY_TEXT_MAX),
      answer: trimmedText(item.answer, STUDY_TEXT_MAX)
    }))
    .filter((card) => card.question && card.answer)
    .slice(0, STUDY_CARDS_MAX)
  return cards.length ? cards : undefined
}

/**
 * Which cards were missed, as indexes into the deck. A number that is not a card is left out.
 *
 * @param value - a list, or the text `1,4` the window sends
 * @param count - how many cards the message has
 * @returns the indexes, or nothing when none were missed
 */
export function studyMissedFrom(value: unknown, count: number): number[] | undefined {
  const list = typeof value === 'string' ? value.split(',') : Array.isArray(value) ? value : []
  const indexes = [
    ...new Set(
      list
        .map((item) => (typeof item === 'number' ? item : typeof item === 'string' && item.trim() ? Number(item) : NaN))
        .filter((index) => Number.isInteger(index) && index >= 0 && index < count)
    )
  ].slice(0, STUDY_CARDS_MAX)
  return indexes.length ? indexes : undefined
}

/**
 * «Interrogami a voce» (proposal A of 24/12/2026): the cards of today asked and answered aloud. What was missing is found
 * word by word by the program (`missingPoints`), as when the answer is written: it works with the model off. Logic only.
 */
import { englishWords, italianWords } from './exact/words'
import { fold } from './memorySearch'
import { missingPoints } from './studyAnswer'
import type { StudyCard } from './studyCards'

/** Where the round is with a card: the question is read, one answers, the check is read, one says how it went. */
export type QuizPhase = 'asking' | 'answering' | 'telling' | 'judging'

/** What may be said instead of an answer. */
export type QuizWord = 'knew' | 'again' | 'repeat' | 'show' | 'stop'

/** ! Whole phrases only: «non lo so» is a request, «non lo so di preciso, forse nel 1648» is an answer. */
const PHRASES: Record<QuizWord, RegExp> = {
  stop: /^(?:fioca )?(?:ferma|fermati|basta|basta cosi|smetti|stop|stop it|that s enough)$/,
  repeat:
    /^(?:puoi )?(?:ripeti|ripetere|ripeti la domanda|non ho (?:sentito|capito)|come|repeat|repeat the question|say (?:it|that) again)$/,
  show: /^(?:non (?:lo |la )?so|non (?:me )?(?:lo |la )?ricordo|boh|passo|dimmelo|dimmela|dimmi la risposta|i (?:don t|do not) know|no idea|pass|tell me|show me the answer)$/,
  again:
    /^(?:no|non la sapevo|non lo sapevo|da ripassare|ripassare|ripasso|sbagliata|review(?: it)?(?: again)?|i (?:didn t|did not)(?: know(?: it)?)?)$/,
  knew: /^(?:si|la sapevo|lo sapevo|si la sapevo|sapevo|giusta|giusto|yes|i knew(?: it)?|knew it|yes i knew it|i did)$/
}

/**
 * What a short phrase asks for.
 *
 * @param said - what was heard
 * @param among - the ones that count at that moment
 * @returns the request, or null when it is an answer, or nothing known
 * @example quizWord('Non lo so.', ['show']) // 'show'
 */
export function quizWord(said: string, among: QuizWord[]): QuizWord | null {
  const plain = fold(said)
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim()
  return among.find((word) => PHRASES[word].test(plain)) ?? null
}

/** The answer with its numbers also in digits, when they are those of the card: «milleseicentoquarantotto» is 1648. */
function withDigits(said: string, expected: string): string {
  const joined = fold(said).replace(/[^\p{L}]+/gu, '')
  const numbers = [...new Set(expected.match(/\d{1,6}/g) ?? [])].filter((digits) =>
    [italianWords(Number(digits)), englishWords(Number(digits))].some((words) =>
      joined.includes(fold(words).replace(/[^\p{L}]+/gu, ''))
    )
  )
  return [said, ...numbers].join(' ')
}

/**
 * What an answer said aloud left out.
 *
 * @param card - the card
 * @param said - what was heard; empty when the person asked to be told
 * @returns the words of the card that were missing, none when everything was there
 */
export const missingAloud = ({ question, answer }: StudyCard, said: string): string[] =>
  missingPoints(answer, withDigits(said, answer), question)

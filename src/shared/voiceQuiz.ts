/**
 * «Interrogami a voce» (proposal A of 24/12/2026): the cards of today asked and answered aloud. What was missing is found
 * word by word by the program (`missingPoints`), as when the answer is written: it works with the model off. Logic only.
 */
import { localDay } from './dayKey'
import { fold, STOP_WORDS } from './memorySearch'
import { numbersSaid, plainNumbers } from './spokenNumbers'
import { missingPoints } from './studyAnswer'
import type { StudyCard } from './studyCards'
import type { TodayCard } from './studyReview'
import type { Conversation, UiMessage } from './types'
import type { Lingua } from './lingue/index'
import { languageOfText } from './listen'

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
    /^(?:no|(?:no )?(?:non l[ao] sapevo|da ripassare|ripassare|ripasso|(?:era )?sbagliat[ao])|(?:no )?review(?: it)?(?: again)?|(?:no )?i (?:didn t|did not)(?: know(?: it)?)?)$/,
  knew: /^(?:si|(?:si )?l[ao] sapevo|sapevo|giusta|giusto|yes|i knew(?: it)?|knew it|yes i knew it|i did)$/
}

/**
 * What a short phrase asks for.
 *
 * @param said - what was heard
 * @param among - the ones that count at that moment
 * @param card - the card being answered: when the phrase is its answer («Basta», «Il passo») it asks for nothing
 * @returns the request, or null when it is an answer, or nothing known
 * @example quizWord('Non lo so.', ['show']) // 'show'
 */
export function quizWord(said: string, among: QuizWord[], card?: StudyCard): QuizWord | null {
  const plain = fold(said)
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim()
  const word = among.find((one) => PHRASES[one].test(plain)) ?? null
  return word && card && missingAloud(card, said).length === 0 ? null : word
}

/** The words of a text, folded. */
const wordsOf = (text: string): string[] => fold(text).match(/[\p{L}\p{N}]+/gu) ?? []

/**
 * Whether a short answer, without words long enough to be looked for one by one («7», «Oro», «Sì»), was said.
 *
 * @param answer - the answer of the card, its numbers in digits alone
 * @param question - the question: what it says already counts only when the answer says nothing else
 * @param said - what was heard, with the numbers of the card in digits
 * @returns true when all its words were said
 */
function saidWhole(answer: string, question: string, said: string): boolean {
  const all = wordsOf(answer)
  const given = new Set(wordsOf(question))
  const numbers = all.some((word) => /^\d+$/.test(word))
  // Each sieve holds only if something is left: «Sì» is a filler word, and the whole answer.
  const sieves: ((word: string) => boolean)[] = [
    (word) => !given.has(word),
    (word) => !STOP_WORDS.has(word),
    // With a number, two letters are a unit, which is said in full: «7 km».
    (word) => !numbers || word.length > 2 || /^\d+$/.test(word)
  ]
  const needed = sieves.reduce((words, keep) => (words.some(keep) ? words.filter(keep) : words), all)
  const heard = new Set(wordsOf(said))
  // Signs alone («+») cannot be checked: they are never said to be right.
  return needed.length > 0 && needed.every((word) => heard.has(word))
}

/**
 * What an answer said aloud left out.
 *
 * @param card - the card
 * @param said - what was heard; empty when the person asked to be told
 * @returns the words of the card that were missing, or the whole answer when it is a short one; none when everything
 * was there
 */
export function missingAloud({ question, answer }: StudyCard, said: string): string[] {
  const { text: expected, written } = plainNumbers(answer)
  const heard = [plainNumbers(said).text, ...numbersSaid(said, answer)].join(' ')
  // Nothing to look for word by word: silence would be right too.
  if (missingPoints(expected, '', question).length === 0) return saidWhole(expected, question, heard) ? [] : [answer]
  return missingPoints(expected, heard, question).map((word) => written.get(word) ?? word)
}

/**
 * The language to read and hear the cards of a chat in: one card is too short to tell, all of them are not.
 *
 * @param messages - the messages of the chat
 * @param otherwise - the language of the screen, when the cards do not tell
 * @returns the language of the cards
 */
export const cardsLanguage = (messages: Pick<UiMessage, 'studyCards'>[], otherwise: Lingua): Lingua =>
  languageOfText(
    messages
      .flatMap(({ studyCards }) => studyCards ?? [])
      .map(({ question, answer }) => `${question} ${answer}`)
      .join('\n'),
    otherwise
  )

/** Where a card is: its chat, its answer, its place among the cards. */
export type CardPlace = Pick<TodayCard, 'conversationId' | 'messageId' | 'index'>

/**
 * How many cards of a round come back tomorrow, from what the computer remembers of them.
 *
 * @param cards - the cards of the round
 * @param chats - the chats as the computer sent them after the last answer
 * @param now - that moment, in milliseconds
 * @returns how many, or null when the day of even one card is not known
 */
export function backTomorrow(
  cards: CardPlace[],
  chats: Pick<Conversation, 'id' | 'messages'>[],
  now: number
): number | null {
  const day = new Date(now)
  const tomorrow = localDay(new Date(day.getFullYear(), day.getMonth(), day.getDate() + 1))
  let count = 0
  for (const { conversationId, messageId, index } of cards) {
    const message = chats.find(({ id }) => id === conversationId)?.messages.find(({ id }) => id === messageId)
    const memory = message?.studyPlan?.find(({ i }) => i === index)
    if (!memory) return null
    if (localDay(new Date(memory.due)) <= tomorrow) count += 1
  }
  return count
}

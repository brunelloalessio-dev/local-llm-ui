/**
 * A question with buttons: when a fact is missing, the model asks it with two to four short choices.
 * The model only draws the card; a tap sends the choice as a normal message of the person, so nothing
 * waits on the computer and the phone works the same. Logic only, with no Electron and no DOM.
 */
import { CHOICE_OPTION_MAX, CHOICE_OPTIONS_MAX, CHOICE_OPTIONS_MIN, CHOICE_QUESTION_MAX } from './limits'
import { fold } from './memorySearch'
import { isObject, oneLine } from './validate'

/** The name of the tool the model calls. */
export const CHOICE_TOOL = 'chiedi_scelta'

/** The question an answer stops on. ! Stored on disk with the message: the names do not change. */
export type ChoiceQuestion = { question: string; options: string[] }

/**
 * The choices, one line each, without empty or repeated ones (case and accents ignored).
 *
 * @param value - what came in, not trusted
 * @returns at most `CHOICE_OPTIONS_MAX` choices
 */
function cleanOptions(value: unknown): string[] {
  if (!Array.isArray(value)) return []
  const out: string[] = []
  for (const item of value) {
    const option = oneLine(item, CHOICE_OPTION_MAX)
    if (option && !out.some((known) => fold(known) === fold(option))) out.push(option)
    if (out.length === CHOICE_OPTIONS_MAX) break
  }
  return out
}

/**
 * The question the model asked, or what is wrong with it, said so that the model can fix it.
 *
 * @param args - the arguments of the call, not trusted
 * @returns the question, or an error in Italian for the model
 * @example choiceFromArgs({ domanda: 'Che tono?', scelte: ['Formale', 'Cordiale'] })
 */
export function choiceFromArgs(args: Record<string, unknown>): ChoiceQuestion | { error: string } {
  const question = oneLine(args.domanda, CHOICE_QUESTION_MAX)
  const options = cleanOptions(args.scelte)
  if (!question) return { error: 'manca la domanda.' }
  if (options.length < CHOICE_OPTIONS_MIN)
    return { error: `servono da ${CHOICE_OPTIONS_MIN} a ${CHOICE_OPTIONS_MAX} scelte diverse.` }
  return { question, options }
}

/**
 * The question saved on a message, keeping it only when it is well formed: it comes from disk or a copy.
 *
 * @param value - what was stored, not trusted
 * @returns the question, or nothing
 */
export function choiceFrom(value: unknown): ChoiceQuestion | undefined {
  if (!isObject(value)) return undefined
  const question = oneLine(value.question, CHOICE_QUESTION_MAX)
  const options = cleanOptions(value.options)
  return question && options.length >= CHOICE_OPTIONS_MIN ? { question, options } : undefined
}

/** Where the question is asked: on a card with buttons, in an automation, or where only text arrives (Telegram, Shortcuts). */
export type ChoicePlace = 'card' | 'automation' | 'text'

/**
 * What the model reads back after asking.
 *
 * @param place - where the question is asked
 * @param choice - the question
 * @returns the text for the model
 */
export function choiceAnswer(place: ChoicePlace, choice: ChoiceQuestion): string {
  if (place === 'automation')
    return `Nessuno può rispondere adesso: scegli tu «${choice.options[0]}» o la scelta più ragionevole, dillo in una riga all’inizio e vai avanti.`
  if (place === 'text') return 'Qui non ci sono tasti: scrivi la domanda con le scelte in un elenco numerato e fermati.'
  return 'Domanda mostrata con i tasti sotto la risposta: aspetta la scelta dell’utente.'
}

/**
 * The line the chat keeps for the model in place of the card, so that the next message reads as the answer to it.
 *
 * @param choice - the question
 * @returns the line
 * @example choiceTurn({ question: 'Che tono?', options: ['Formale', 'Cordiale'] }) // 'Che tono? (Formale / Cordiale)'
 */
export const choiceTurn = (choice: ChoiceQuestion): string => `${choice.question} (${choice.options.join(' / ')})`

/**
 * The choice the person made, when the message after the question is one of its choices (a tap, or the
 * same words typed). Anything else means the question was set aside.
 *
 * @param choice - the question
 * @param next - the text of the message after it, if any
 * @returns the choice, or null
 * @example chosenOption({ question: 'Quale?', options: ['A', 'B'] }, ' b ') // 'B'
 */
export function chosenOption(choice: ChoiceQuestion, next: string | undefined): string | null {
  const said = fold(next?.trim() ?? '')
  return said ? (choice.options.find((option) => fold(option) === said) ?? null) : null
}

/**
 * The choice a number key picks, on the computer: 1 for the first, up to the number of choices.
 *
 * @param choice - the question
 * @param key - the key pressed
 * @returns the choice, or null for any other key
 */
export function optionForKey(choice: ChoiceQuestion, key: string): string | null {
  const index = /^[1-9]$/.test(key) ? Number(key) - 1 : -1
  return choice.options[index] ?? null
}

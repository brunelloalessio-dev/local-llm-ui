/**
 * «Tidy» for dictated text: the request to the model and the clean-up of its answer. Pure.
 * ! The request goes through the same `chiedi` as the shortcuts, so it uses the everyday model with the same
 * ! `num_ctx` as the chats: nothing is reloaded.
 */
import { ASK_TEXT_MAX, DICTATION_TIDY_MIN } from './limits'

/**
 * Whether a dictated piece is worth sending to the model.
 *
 * @param text - what was dictated
 * @returns true for a piece of a reasonable length
 */
export function canTidy(text: string): boolean {
  const size = text.trim().length
  return size >= DICTATION_TIDY_MIN && size <= ASK_TEXT_MAX - 600
}

/**
 * The request: remove hesitations and repeats, add punctuation and capitals, change nothing else.
 * Written in Italian like the other requests to the model, and asks to answer in the language of the text.
 *
 * @param text - what was dictated
 * @returns the text to ask
 */
export function tidyPrompt(text: string): string {
  return [
    'Ripulisci questo testo dettato a voce.',
    'Togli le esitazioni (ehm, cioè, allora…) e le parole ripetute, metti punteggiatura e maiuscole.',
    'Non cambiare il senso, non aggiungere niente, non tradurre: resta nella lingua del testo.',
    'Rispondi solo con il testo ripulito, senza introduzioni, senza virgolette.',
    '',
    text.trim()
  ].join('\n')
}

/**
 * The tidied text from the model's answer: no quotes or fences around it, no empty lines at the ends.
 *
 * @param answer - what the model wrote
 * @returns the text, empty if there is nothing
 * @example tidyResult('"Ciao, come stai?"') // 'Ciao, come stai?'
 */
export function tidyResult(answer: string): string {
  let text = answer.trim()
  const fenced = /^```[a-z]*\n([\s\S]*?)\n```$/.exec(text)
  if (fenced) text = fenced[1].trim()
  const quoted = /^(["«“])([\s\S]*)(["»”])$/.exec(text)
  if (quoted && !quoted[2].includes(quoted[1])) text = quoted[2].trim()
  return text
}

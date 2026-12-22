/** The answer to a voice note: a short message to paste where the voice note came from. Fioca never sends it. */
import { isVoiceNoteName } from './voiceNotes'

/** Asks for a reply to be written, and not whether one is needed. */
const ASKS =
  /(?<!devo |dovrei |need to |have to )\b(?:rispondi\w*|(?:scrivi|prepara)\w*[^.?!]{0,30}\brisposta|reply|answer (?:him|her|them|this)|write[^.?!]{0,30}\breply)\b/i

/**
 * Whether a message asks to answer a voice note.
 *
 * @param text - what the person wrote
 * @param documents - the names of what is attached in the chat
 * @returns true when one is a voice note and a reply is asked for
 */
export const asksVoiceReply = (text: string, documents: string[]): boolean =>
  documents.some(isVoiceNoteName) && ASKS.test(text)

/** What goes to the model with the request: the answer is the message itself. */
export const VOICE_REPLY_NOTE =
  '\n\n[Nota di Fioca, non dell’utente] Scrivi il messaggio con cui l’utente risponde a chi ha mandato il vocale: parla in ' +
  'prima persona come lui, con il suo tono se lo conosci, come si scrive in una chat. Corto, al massimo quattro frasi, nella ' +
  'lingua del vocale. Se non sai cosa vuole rispondere, conferma di aver capito senza prendere impegni a nome suo. Rispondi ' +
  'solo con il testo del messaggio: niente virgolette, titoli, elenchi, blocchi, spiegazioni o strumenti.'

/**
 * An answer as it is pasted in a chat: WhatsApp has its own bold, and quotes around everything are not wanted.
 *
 * @param answer - what the model wrote
 * @returns the plain message
 */
export const messageText = (answer: string): string =>
  answer
    .trim()
    .replace(/\*\*(.+?)\*\*/g, '*$1*')
    .replace(/^«([^«»]*)»$|^“([^“”]*)”$|^"([^"]*)"$/, (_all, a?: string, b?: string, c?: string) => a ?? b ?? c ?? '')

/**
 * The link that opens WhatsApp on the device with a message ready: who gets it is chosen there.
 *
 * @param message - the text
 * @returns the address, which no site sees
 */
export const whatsAppLink = (message: string): string => `whatsapp://send?text=${encodeURIComponent(message)}`

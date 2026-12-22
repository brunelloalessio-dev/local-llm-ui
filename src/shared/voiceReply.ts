/** The answer to a voice note: a short message to paste where the voice note came from. Fioca never sends it. */
import { isVoiceNoteName } from './voiceNotes'

/**
 * Asks for the message to send back. ! «Rispondimi in italiano» and «rispondi in breve: cosa ha detto?» are for Fioca, and
 * «dimmi se devo rispondere» asks whether one is needed.
 */
const ASKS =
  /^\s*(?:rispondi|reply)[\s.!]*$|(?<!\p{L})rispondi(?:gli|le|amogli|amole)(?!\p{L})|(?<!\p{L})rispondi\s+(?:che|di|a quest|a lui|a lei|al vocale|al messaggio|per me)|(?<!\p{L})(?:scrivi|scrivimi|prepara|preparami)\s[^.?!]{0,30}risposta(?!\p{L})|\breply\s+(?:that|to|with|saying)\b|\banswer (?:him|her|them)\b|\bwrite [^.?!]{0,30}\breply\b/iu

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

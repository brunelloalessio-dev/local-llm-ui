import type { OllamaMessage } from './types'

/** Opening of the summary turn. ! Saved chats are recognised by it. */
const INIZIO = 'Riassunto della chat fin qui.'
/** The model's reply that closes the summary. */
const RIPRESA = 'Continuo da questo riassunto.'

/**
 * The two turns that take the place of the chat after compacting.
 *
 * @param riassunto The summary written by the model.
 */
export function turniDalRiassunto(riassunto: string): OllamaMessage[] {
  return [
    { role: 'user', content: `${INIZIO} Usalo come contesto, senza ripeterlo se non serve:\n\n${riassunto}` },
    { role: 'assistant', content: RIPRESA }
  ]
}

/**
 * The turn left by compacting. It is not a message from the writer, so redo and edit
 * do not remove it.
 *
 * @param message A turn of the transcript.
 * @param indice Its position: the summary can only be the first.
 */
export function eRiassunto(message: OllamaMessage, indice: number): boolean {
  return indice === 0 && message.role === 'user' && message.content.startsWith(INIZIO)
}

/**
 * What the model has in mind, written for whoever has to summarise it. It starts from
 * the transcript and not from the messages on screen: that also holds the notes of
 * documents read in parts and the previous summary.
 *
 * @param transcript What goes to the model.
 * @returns The text to summarise.
 */
export function testoPerRiassunto(transcript: OllamaMessage[]): string {
  const blocchi: string[] = []
  for (const [indice, message] of transcript.entries()) {
    if (message.hidden || message.role === 'tool') continue
    const testo = (message.content || '').trim()
    if (!testo || testo === RIPRESA) continue
    if (eRiassunto(message, indice)) blocchi.push(testo)
    else blocchi.push(`${message.role === 'user' ? 'Utente' : 'Assistente'}:\n${testo}`)
  }
  return blocchi.join('\n\n')
}

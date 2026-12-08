import { readReplyTail } from '../../shared/replyTail'
import { notebookNote } from '../../shared/notebooks'
import type { Conversation } from '../../shared/types'
import { askOnce } from '../ollama'
import { getConversation, getSettings, saveConversation } from '../store'
import type { Emit } from './running'
import { titleFrom } from './request'

/** Prompt for the extra request after an answer: new memory lines, follow-ups and a title, as JSON. */
const CODA = `Rispondi soltanto con un oggetto JSON, senza testo intorno.
Forma: {"memoria":[],"seguiti":[],"titolo":""}
memoria: zero, una o due frasi nuove e stabili sull'utente (dove vive, gusti, lavoro, progetti). Niente notizie, niente fatti del giorno, niente cose già scritte nella nota. Ogni frase sta in 140 caratteri. Se non c'è niente, array vuoto.
seguiti: tre messaggi brevi che l'utente potrebbe scrivere adesso per continuare, concreti, in italiano, massimo 90 caratteri. Non scrivere "dimmi di più".
titolo: di che cosa parla questo scambio, da 2 a 6 parole in italiano, senza virgolette e senza punto.`

/**
 * After an answer, asks the model for follow-up messages, memory lines and a title, saves them
 * and sends the `coda` event. The event goes out empty when there is nothing to add or on
 * failure; nothing is sent if stopped while the model was working.
 *
 * @param emit - sends the event to the clients
 * @param conversation - the chat just answered
 * @param messageId - the answer the suggestions belong to
 * @param domanda - what the user asked
 * @param risposta - what the model wrote
 * @param signal - the reply's abort signal
 */
export async function proponi(
  emit: Emit,
  conversation: Conversation,
  messageId: string,
  domanda: string,
  risposta: string,
  signal: AbortSignal
): Promise<void> {
  const vuota = { type: 'coda' as const, conversationId: conversation.id, messageId, seguiti: [], memoria: [] }
  if (signal.aborted || !risposta.trim()) {
    emit(vuota)
    return
  }
  try {
    const settings = getSettings()
    const nota = notebookNote(settings, conversation.quadernoId).trim().slice(0, 3000)
    const raw = await askOnce(
      settings,
      conversation.model,
      CODA,
      `Nota già salvata:\n${nota || '(vuota)'}\n\nMessaggio:\n${domanda.slice(0, 1000)}\n\nRisposta:\n${risposta.slice(0, 2500)}`,
      signal
    )
    if (signal.aborted) return
    // Read the chat again: it may have moved on while the model was working.
    const fresco = getConversation(conversation.id)
    const message = fresco?.messages.find((item) => item.id === messageId)
    const ultimo = fresco?.messages[fresco.messages.length - 1]
    if (!fresco || !message || ultimo?.id !== messageId) {
      emit(vuota)
      return
    }
    const coda = readReplyTail(raw)
    message.seguiti = coda.seguiti
    if (coda.memoria.length) message.memoria = { righe: coda.memoria, stato: 'proposta' }
    // The title is chosen on the first exchange and only over the provisional one: a typed one stays.
    const primo = fresco.messages[0]
    const provvisorio = titleFrom(primo.content || primo.documenti?.[0]?.nome || 'Foto')
    const titolo = fresco.messages.length === 2 && fresco.title === provvisorio ? coda.titolo : undefined
    if (titolo) fresco.title = titolo
    saveConversation(fresco)
    emit({ ...vuota, seguiti: coda.seguiti, memoria: coda.memoria, ...(titolo ? { titolo } : {}) })
  } catch {
    if (!signal.aborted) emit(vuota)
  }
}

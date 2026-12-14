import { REPLY_TAIL_SCHEMA, readReplyTail } from '../../shared/replyTail'
import { computerTexts } from '../language'
import { notebookNote } from '../../shared/notebooks'
import type { Conversation } from '../../shared/types'
import { askOnce } from '../ollama'
import { getConversation, getSettings, saveConversation } from '../store'
import type { Emit } from './running'
import { titleFrom } from './request'

/** Prompt for the extra request after an answer: new memory lines, follow-ups and a title, as JSON. */
const TAIL_PROMPT = `Rispondi soltanto con un oggetto JSON, senza testo intorno.
Forma: {"memoria":[],"seguiti":[],"titolo":""}; ogni voce di memoria è {"frase":"","fonte":""}.
memoria: quasi sempre vuota. Solo se nel Messaggio l'utente dice di sé, in prima persona, qualcosa di stabile (dove vive, gusti, lavoro, progetti): al massimo due voci {"frase":"...","fonte":"..."}. "fonte" copia le parole esatte scritte dall'utente nel Messaggio. Mai fatti presi dalla Risposta, da notizie o da pagine web; niente cose già scritte nella nota; niente se il Messaggio è solo una domanda su un argomento. "frase" sta in 140 caratteri, nella lingua del messaggio. Se non c'è niente, array vuoto.
seguiti: tre messaggi brevi che l'utente potrebbe scrivere adesso per continuare, concreti, nella lingua del messaggio, massimo 90 caratteri. Non scrivere "dimmi di più".
titolo: di che cosa parla questo scambio, da 2 a 6 parole nella lingua del messaggio, senza virgolette e senza punto.`

/**
 * After an answer, asks the model for follow-up messages, memory lines and a title, saves them
 * and sends the `coda` event. The event goes out empty when there is nothing to add or on
 * failure; nothing is sent if stopped while the model was working.
 *
 * @param emit - sends the event to the clients
 * @param conversation - the chat just answered
 * @param messageId - the answer the suggestions belong to
 * @param question - what the user asked
 * @param answer - what the model wrote
 * @param signal - the reply's abort signal
 */
export async function suggest(
  emit: Emit,
  conversation: Conversation,
  messageId: string,
  question: string,
  answer: string,
  signal: AbortSignal
): Promise<void> {
  const empty = { type: 'coda' as const, conversationId: conversation.id, messageId, seguiti: [], memoria: [] }
  if (signal.aborted || !answer.trim()) {
    emit(empty)
    return
  }
  try {
    const settings = getSettings()
    const note = notebookNote(settings, conversation.quadernoId).trim().slice(0, 3000)
    const raw = await askOnce(
      settings,
      conversation.model,
      TAIL_PROMPT,
      `Nota già salvata:\n${note || '(vuota)'}\n\nMessaggio:\n${question.slice(0, 1000)}\n\nRisposta:\n${answer.slice(0, 2500)}`,
      signal,
      REPLY_TAIL_SCHEMA
    )
    if (signal.aborted) return
    // Read the chat again: it may have moved on while the model was working.
    const fresh = getConversation(conversation.id)
    const message = fresh?.messages.find((item) => item.id === messageId)
    const last = fresh?.messages[fresh.messages.length - 1]
    if (!fresh || !message || last?.id !== messageId) {
      emit(empty)
      return
    }
    const tail = readReplyTail(raw, question)
    message.seguiti = tail.seguiti
    // A card the model already proposed with the memory tool stays: one card per answer.
    if (tail.memoria.length && !message.memoria) message.memoria = { righe: tail.memoria, stato: 'proposta' }
    // The title is chosen on the first exchange and only over the provisional one: a typed one stays.
    const first = fresh.messages[0]
    const provisional = titleFrom(first.content || first.documenti?.[0]?.nome || computerTexts().computer.photoTitle)
    const title = fresh.messages.length === 2 && fresh.title === provisional ? tail.titolo : undefined
    if (title) fresh.title = title
    saveConversation(fresh)
    emit({ ...empty, seguiti: tail.seguiti, memoria: tail.memoria, ...(title ? { titolo: title } : {}) })
  } catch {
    if (!signal.aborted) emit(empty)
  }
}

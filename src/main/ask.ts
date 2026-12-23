import type { AskResult } from '../shared/types'
import type { AskInput } from '../shared/requests'
import { busyMessage, replyInProgress, startChat } from './chat'
import { computerTexts } from './language'
import { publish } from './eventStream'
import type { ReadAttachment } from './receivedFile'
import { createConversation, getConversation, saveConversation } from './store'

/**
 * The sentence for a question that never reached the model.
 *
 * @param kind empty, or longer than the limit
 * @returns the sentence in the computer's language
 */
function refused(kind: 'vuoto' | 'lungo'): string {
  const errors = computerTexts().errors
  return kind === 'lungo' ? errors.tooLong : errors.emptyMessage
}

/**
 * Asks the model one thing, as a new chat, and waits until the answer is saved.
 * The chat does not become the open one: someone may be writing in the window.
 *
 * @param input the question, already checked, or why it was refused
 * @param attached a photo or a document sent from the share sheet of a phone; then the Web stays off
 * @returns the answer, or why there is none. The chat stays either way once it was created.
 */
export async function askFioca(input: AskInput, attached?: ReadAttachment): Promise<AskResult> {
  if ('errore' in input) return { ok: false, errore: refused(input.errore) }
  if (replyInProgress()) return { ok: false, errore: busyMessage() }
  const chat = createConversation({ attiva: false })
  if (attached) {
    chat.webSearch = false
    saveConversation(chat)
  }
  const assistantId = crypto.randomUUID()
  await startChat(
    publish,
    {
      conversationId: chat.id,
      userId: crypto.randomUUID(),
      assistantId,
      text: input.text,
      ...attached,
      ...(attached && { sent: true }),
      mode: chat.mode,
      model: chat.model,
      webSearch: chat.webSearch,
      unattended: true
    },
    { automatico: true }
  )
  const message = getConversation(chat.id)?.messages.find((item) => item.id === assistantId)
  if (!message?.content.trim() || message.error) {
    return { ok: false, errore: message?.error || computerTexts().errors.noReply, chatId: chat.id }
  }
  return { ok: true, answer: message.content, chatId: chat.id }
}

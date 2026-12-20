import { ASIDE_QUOTE_MAX } from '../shared/limits'
import { keptTitle } from '../shared/sideChat'
import { cutText } from '../shared/validate'
import { computerTexts } from './language'
import { createConversation, deleteConversation, getConversation, getState, saveConversation, setActive } from './store'

/**
 * Opens a temporary chat to ask something about one answer without touching the chat it is in. The new
 * chat keeps the model, Web and tag of the original, starts from the quoted answer, and is never saved:
 * it disappears when another chat is opened. The original is not changed, so its cache stays valid.
 *
 * @param id - the chat the answer is in
 * @param messageId - the answer to ask about
 * @param beside - true for the panel next to the chat: the new chat is not opened, the original stays in front
 *   and an earlier side chat of it is let go
 * @returns false when the chat or the answer is not there
 */
export function startSideChat(id: string, messageId: string, beside = false): boolean {
  const source = getConversation(id)
  const answer = source?.messages.find((message) => message.id === messageId && message.role === 'assistant')
  if (!source || !answer?.content.trim()) return false
  const texts = computerTexts().chat
  const quote = cutText(answer.content, ASIDE_QUOTE_MAX)
  if (beside) for (const old of sideChatsOf(id)) deleteConversation(old.id)
  const aside = createConversation({ temporary: true, quadernoId: source.quadernoId, attiva: !beside })
  aside.title = texts.asideTitle(source.title).slice(0, 80)
  aside.model = source.model
  aside.webSearch = source.webSearch
  aside.tag = source.tag
  aside.transcript = [
    // The model is told in Italian, as every hidden request, and answers in the language of the person.
    {
      role: 'user',
      content: `Ti cito una tua risposta di un'altra chat. Usala come contesto per le mie prossime domande, senza ripeterla:\n\n${quote}`
    },
    { role: 'assistant', content: 'Va bene, dimmi pure cosa vuoi sapere.' }
  ]
  aside.continuedFrom = { id: source.id, title: source.title, summary: quote }
  saveConversation(aside)
  return true
}

/**
 * The temporary chats started from one chat, as the panel beside it shows them.
 *
 * @param id - the original chat
 * @returns its side chats, newest first
 */
export function sideChatsOf(id: string) {
  return getState().conversations.filter((chat) => chat.temporary && chat.continuedFrom?.id === id)
}

/**
 * Whether a chat is a side chat shown in the panel, that is not the open one: answering in it must not open it.
 *
 * @param id - the chat
 * @returns true for a temporary chat that came from another one and is not the open chat
 */
export function isPanelChat(id: string): boolean {
  const state = getState()
  const chat = state.conversations.find((item) => item.id === id)
  return Boolean(chat?.temporary && chat.continuedFrom && state.activeId !== id)
}

/**
 * Keeps a side chat: it becomes an ordinary chat, saved like the others, titled by its first question,
 * and it opens. It still says which chat it came from, so the original is one click away and stays as it was.
 *
 * @param id - the side chat
 * @returns false when it is not a side chat or nothing was asked in it yet
 */
export function keepSideChat(id: string): boolean {
  const chat = getConversation(id)
  if (!chat?.temporary || !chat.continuedFrom) return false
  if (!chat.messages.some((message) => message.role === 'user')) return false
  delete chat.temporary
  chat.title = keptTitle(chat)
  saveConversation(chat)
  setActive(chat.id)
  return true
}

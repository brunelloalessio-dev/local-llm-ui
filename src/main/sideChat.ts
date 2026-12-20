import { ASIDE_QUOTE_MAX } from '../shared/limits'
import { cutText } from '../shared/validate'
import { computerTexts } from './language'
import { createConversation, getConversation, saveConversation } from './store'

/**
 * Opens a temporary chat to ask something about one answer without touching the chat it is in. The new
 * chat keeps the model, Web and tag of the original, starts from the quoted answer, and is never saved:
 * it disappears when another chat is opened. The original is not changed, so its cache stays valid.
 *
 * @param id - the chat the answer is in
 * @param messageId - the answer to ask about
 * @returns false when the chat or the answer is not there
 */
export function startSideChat(id: string, messageId: string): boolean {
  const source = getConversation(id)
  const answer = source?.messages.find((message) => message.id === messageId && message.role === 'assistant')
  if (!source || !answer?.content.trim()) return false
  const texts = computerTexts().chat
  const quote = cutText(answer.content, ASIDE_QUOTE_MAX)
  const aside = createConversation({ temporary: true, quadernoId: source.quadernoId })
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

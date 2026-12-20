// «Rifai» on a passage selected in an answer: the model writes that passage again, and it takes the old
// one's place in the answer. The old answer stays as the latest earlier version, for «Annulla».
import { PASSAGE_CONTEXT_MAX } from '../shared/limits'
import { cleanPassage, locatePassage, replaceSpan } from '../shared/passage'
import type { PassageRedoResult } from '../shared/types'
import { cutText } from '../shared/validate'
import { askOnce } from './ollama'
import { changeAnswerText } from './storage/answerText'
import { getConversation, getSettings } from './store'

/** What the model is asked: only the passage, in the same shape, so it fits where the old one was. */
const PASSAGE_PROMPT = `Ti do una tua risposta e un pezzo preso da quella risposta.
Riscrivi solo quel pezzo: stesso senso, stesso tono, stessa lingua, ma scritto meglio.
Deve potersi mettere al posto di quello vecchio dentro la stessa frase o lo stesso elenco: tieni la stessa forma, Markdown compreso, e più o meno la stessa lunghezza.
Rispondi solo con il pezzo nuovo, senza virgolette, senza titoli e senza commenti.`

/** How long the model may take, in milliseconds: a passage is short. */
const PASSAGE_TIMEOUT_MS = 180_000

/**
 * Writes a passage of an answer again and puts it in place of the old one.
 *
 * @param conversationId - the chat
 * @param messageId - the answer the passage was selected in
 * @param selected - the passage as the screen shows it
 * @returns the new passage and where the old answer went among the versions, or why nothing changed
 */
export async function redoPassage(
  conversationId: string,
  messageId: string,
  selected: string
): Promise<Exclude<PassageRedoResult, { ok: true }> | { ok: true; version: number; passage: string }> {
  const conversation = getConversation(conversationId)
  const message = conversation?.messages.find((item) => item.id === messageId)
  const before = message?.role === 'assistant' ? message.content : ''
  const span = before ? locatePassage(before, selected) : null
  if (!conversation || !span) return { ok: false, reason: 'notFound' }
  const settings = getSettings()
  // The model of the chat: the answer was already written by a model of this chat, here or online.
  const model = conversation.model || settings.defaultModel
  const user =
    `Risposta intera:\n${cutText(before, PASSAGE_CONTEXT_MAX)}\n\n` +
    `Pezzo da rifare:\n${before.slice(span.start, span.end)}`
  const raw = await askOnce(settings, model, PASSAGE_PROMPT, user, AbortSignal.timeout(PASSAGE_TIMEOUT_MS)).catch(
    () => ''
  )
  const passage = cleanPassage(raw)
  if (!passage) return { ok: false, reason: 'failed' }
  // ! The answer may have changed while the model wrote (another device, a version chosen): then nothing changes.
  const version = changeAnswerText(conversationId, messageId, before, replaceSpan(before, span, passage))
  return version === null ? { ok: false, reason: 'notFound' } : { ok: true, version, passage }
}

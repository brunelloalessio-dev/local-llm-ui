// «What I decided so far»: the chat's own model reads the chat once and lists decisions, things to do
// and stable facts. The same model and the same context size as the chat, so Ollama loads nothing new.
import { DECISIONS_PROMPT, parseDecisions } from '../shared/decisions'
import { withoutCalendar } from '../shared/calendar'
import { DECISIONS_CHAT_MAX } from '../shared/limits'
import { externalService } from '../shared/modelLocation'
import { textToSummarize } from '../shared/summary'
import { askOnce } from './ollama'
import { isWriting } from './reply/running'
import { getConversation, getSettings, saveConversation } from './store'
import { computerTexts } from './language'

/** The drawing in progress: one at a time. */
let drawing = false

/**
 * Draws the lists from a chat and saves them on it.
 *
 * @param id - the chat
 * @returns `ok`, or the reason in words the person can read
 */
export async function drawDecisions(id: string): Promise<{ ok: true } | { ok: false; errore: string }> {
  const errors = computerTexts().errors
  if (isWriting()) return { ok: false, errore: errors.waitForReply }
  if (drawing) return { ok: false, errore: errors.modelBusy }
  const conversation = getConversation(id)
  if (!conversation || conversation.messages.length < 2) return { ok: false, errore: errors.needMessages }
  const settings = getSettings()
  const model = conversation.model || settings.defaultModel
  // ! What was read from the Calendar, a repository or external programs never goes to an online model.
  const online = externalService(settings, model) !== null
  const turns = withoutCalendar(conversation.transcript, online, computerTexts().calendar.notSent)
  // * The most recent part: what was decided last matters most, and a long chat must still fit.
  const text = textToSummarize(turns).slice(-DECISIONS_CHAT_MAX)
  if (text.length < 40) return { ok: false, errore: errors.tooLittle }
  drawing = true
  try {
    const raw = await askOnce(settings, model, DECISIONS_PROMPT, text, AbortSignal.timeout(180_000))
    const decisions = parseDecisions(raw, Date.now())
    if (!decisions) return { ok: false, errore: errors.noSummary }
    const fresh = getConversation(id)
    if (!fresh) return { ok: false, errore: errors.chatNotFound }
    fresh.decisions = decisions
    saveConversation(fresh)
    return { ok: true }
  } catch (error) {
    return { ok: false, errore: (error instanceof Error && error.message) || errors.cannotSummarise }
  } finally {
    drawing = false
  }
}

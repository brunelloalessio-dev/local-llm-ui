import { powerSaveBlocker } from 'electron'
import { splitIntoParts, partSize, documentBudget } from '../../shared/documentParts'
import { withoutCalendar } from '../../shared/calendar'
import { holdsOutsideReading } from '../../shared/memorySearch'
import { externalService } from '../../shared/modelLocation'
import { isSummary, recentPartStart, textToSummarize, turnsFromSummary } from '../../shared/summary'
import { contextOf } from '../../shared/context'
import type { OllamaMessage, Settings } from '../../shared/types'
import { askOnce } from '../ollama'
import { createConversation, getConversation, getSettings, saveConversation } from '../store'
import { isWriting } from './running'
import { computerTexts } from '../language'

/** The compaction in progress: Stop aborts it too. */
export let summarizing: AbortController | null = null

/** Prompt that turns a chat into a summary the model can carry on from. */
const SUMMARY_PROMPT = `Riassumi la chat, nella lingua in cui scrive l'utente, così un assistente può continuare senza i messaggi originali.
Tieni decisioni, fatti, nomi, numeri e il contenuto utile dei documenti.
Niente preamboli e niente elenchi di fonti.`

/**
 * Summarises a text. A chat too big to fit whole is summarised in parts, so none is left out.
 *
 * @param settings - the model server and context size
 * @param model - the model that writes the summary
 * @param text - the chat as plain text
 * @param signal - aborts the work
 * @param onProgress - receives progress messages when there are several parts
 * @returns the part summaries joined together
 * @throws if aborted, or if the model writes nothing
 */
async function summarize(
  settings: Settings,
  model: string,
  text: string,
  signal: AbortSignal,
  onProgress: (text: string) => void
): Promise<string> {
  const parts = splitIntoParts(text, partSize(documentBudget(settings.numCtx, settings.provider === 'openai')))
  const perPart = Math.max(600, Math.min(2000, Math.floor(4000 / parts.length)))
  const summaries: string[] = []
  for (const [index, part] of parts.entries()) {
    signal.throwIfAborted()
    const several = parts.length > 1
    if (several) onProgress(computerTexts().activity.summaryPart(index + 1, parts.length))
    const raw = await askOnce(
      settings,
      model,
      `${SUMMARY_PROMPT} Massimo ${perPart} caratteri.`,
      several ? `Parte ${index + 1} di ${parts.length} della chat:\n\n${part}` : part,
      AbortSignal.any([signal, AbortSignal.timeout(180_000)])
    )
    const cleaned = raw
      .replace(/\s+\n/g, '\n')
      .trim()
      .slice(0, perPart * 2)
    if (!cleaned) throw new Error(computerTexts().errors.noSummary)
    summaries.push(cleaned)
  }
  return summaries.join('\n\n')
}

/**
 * Replaces the model's context with a summary. The messages shown in the chat stay.
 *
 * @param id - the chat to compact
 * @param onProgress - receives progress messages
 * @returns `ok`, or the reason in words the user can read
 */
export async function compactConversation(
  id: string,
  onProgress: (text: string) => void = () => {}
): Promise<{ ok: true } | { ok: false; errore: string }> {
  if (isWriting()) return { ok: false, errore: computerTexts().errors.waitForReply }
  if (summarizing) return { ok: false, errore: computerTexts().errors.alreadySummarising }
  const conversation = getConversation(id)
  if (!conversation || conversation.messages.length < 2) {
    return { ok: false, errore: computerTexts().errors.needMessages }
  }
  const turns = conversation.transcript
  const count = turns.length
  const settings = getSettings()
  // ! What was read from the Calendar, a repository or external programs never goes to an online model.
  const online = externalService(settings, conversation.model || settings.defaultModel) !== null
  const text = textToSummarize(withoutCalendar(turns, online, computerTexts().calendar.notSent))
  if (text.length < 40) return { ok: false, errore: computerTexts().errors.tooLittle }
  const controller = new AbortController()
  summarizing = controller
  const keepAwake = powerSaveBlocker?.start('prevent-app-suspension')
  let summary = ''
  try {
    summary = await summarize(
      settings,
      conversation.model || settings.defaultModel,
      text,
      controller.signal,
      onProgress
    )
  } catch (error) {
    if (controller.signal.aborted) return { ok: false, errore: computerTexts().errors.summaryStopped }
    const message = error instanceof Error ? error.message : ''
    return { ok: false, errore: message || computerTexts().errors.cannotSummarise }
  } finally {
    summarizing = null
    if (keepAwake !== undefined) powerSaveBlocker.stop(keepAwake)
  }
  const fresh = getConversation(id)
  if (!fresh) return { ok: false, errore: computerTexts().errors.chatNotFound }
  // A message that arrived meanwhile from another device must not vanish from the context.
  if (fresh.transcript !== turns || fresh.transcript.length !== count) {
    return { ok: false, errore: computerTexts().errors.chatChanged }
  }
  fresh.transcript = turnsFromSummary(summary, !online && !conversation.repoId)
  fresh.contestoCompatto = true
  delete fresh.contestoToken
  saveConversation(fresh)
  return { ok: true }
}

/** True while the running summary is the automatic one: a new message stops it instead of waiting. */
let automatic = false

/** A new message is about to be answered: an automatic summary gives way to it. */
export function stopAutomaticSummary(): void {
  if (automatic) summarizing?.abort()
}

/**
 * The progressive summary: once a chat fills most of the context, the old part becomes a summary and
 * the latest exchanges stay word for word. It runs after an answer, while the person reads, only with
 * a model that stays here (an online one has no known limit) and only with the switch on.
 * ! It uses the same `num_ctx` as the answers: a different one would make Ollama reload the model.
 *
 * @param id - the chat just answered
 * @returns true when the context was shortened
 */
export async function summarizeOlderPart(id: string): Promise<boolean> {
  const conversation = getConversation(id)
  const settings = getSettings()
  if (!conversation || conversation.automatic || !settings.autoSummary || isWriting() || summarizing) return false
  const model = conversation.model || settings.defaultModel
  if (externalService(settings, model) !== null) return false
  if (!contextOf(conversation, settings.numCtx, false).quasiPieno) return false
  const turns = conversation.transcript
  const start = recentPartStart(turns)
  if (start === null) return false
  const old = turns.slice(0, start)
  // ! A summary hides where its facts came from: one made of Calendar, repository or external readings
  // ! could later reach an online model. Those chats keep their old part, and «Compatta» stays the person's choice.
  if (holdsOutsideReading(old)) return false
  const text = textToSummarize(old)
  if (text.length < 40) return false
  const controller = new AbortController()
  summarizing = controller
  automatic = true
  let summary = ''
  try {
    summary = await summarize(settings, model, text, controller.signal, () => {})
  } catch {
    return false
  } finally {
    summarizing = null
    automatic = false
  }
  const fresh = getConversation(id)
  // A message that arrived meanwhile changed the chat: this summary is already old.
  if (!fresh || fresh.transcript !== turns || fresh.transcript.length !== turns.length) return false
  fresh.transcript = [...turnsFromSummary(summary, !conversation.repoId), ...turns.slice(start)]
  fresh.contestoCompatto = true
  delete fresh.contestoToken
  saveConversation(fresh)
  return true
}

/**
 * The chat up to one message, as plain text for the summary. The messages on screen are used (they
 * stay whole even after a compaction), with the earlier summary in front when there is one.
 *
 * @param messages - the messages from the start of the chat to the chosen one
 * @param transcript - what the model had, to find an earlier summary
 * @returns the text to summarise
 */
function textUpTo(messages: { role: string; content: string }[], transcript: OllamaMessage[]): string {
  const earlier = transcript[0] && isSummary(transcript[0], 0) ? [transcript[0]] : []
  const turns: OllamaMessage[] = [
    ...earlier,
    ...messages
      .filter((message) => message.content.trim())
      .map((message) => ({
        role: message.role === 'user' ? ('user' as const) : ('assistant' as const),
        content: message.content
      }))
  ]
  return textToSummarize(turns)
}

/**
 * «Continue from here»: summarises the chat up to one message and opens a new chat that starts from
 * that summary. The original is not touched, and what came after the message stays there.
 * ! Like the summary of a chat, it does not run on an online model when the chat holds readings
 * ! of the Calendar, a repository or external programs.
 *
 * @param id - the chat to continue
 * @param messageId - the last message that goes into the summary
 * @param onProgress - receives progress messages
 * @returns `ok` with the new chat open, or the reason in words the user can read
 */
export async function continueFromHere(
  id: string,
  messageId: string,
  onProgress: (text: string) => void = () => {}
): Promise<{ ok: true } | { ok: false; errore: string }> {
  if (isWriting()) return { ok: false, errore: computerTexts().errors.waitForReply }
  if (summarizing) return { ok: false, errore: computerTexts().errors.alreadySummarising }
  const source = getConversation(id)
  const at = source ? source.messages.findIndex((message) => message.id === messageId) : -1
  if (!source || at < 0) return { ok: false, errore: computerTexts().errors.chatNotFound }
  const settings = getSettings()
  const model = source.model || settings.defaultModel
  if (externalService(settings, model) !== null) {
    // A chat already summarised here may hold readings the summary no longer shows as such.
    if (source.contestoCompatto) return { ok: false, errore: computerTexts().errors.continueNeedsLocal }
    const note = computerTexts().calendar.notSent
    const cut = withoutCalendar(source.transcript, true, note)
    if (cut.some((turn, index) => turn !== source.transcript[index])) {
      return { ok: false, errore: computerTexts().errors.continueNeedsLocal }
    }
  }
  const text = textUpTo(source.messages.slice(0, at + 1), source.transcript)
  if (text.length < 40) return { ok: false, errore: computerTexts().errors.tooLittle }
  const controller = new AbortController()
  summarizing = controller
  const keepAwake = powerSaveBlocker?.start('prevent-app-suspension')
  let summary = ''
  try {
    summary = await summarize(settings, model, text, controller.signal, onProgress)
  } catch (error) {
    if (controller.signal.aborted) return { ok: false, errore: computerTexts().errors.summaryStopped }
    const message = error instanceof Error ? error.message : ''
    return { ok: false, errore: message || computerTexts().errors.cannotSummarise }
  } finally {
    summarizing = null
    if (keepAwake !== undefined) powerSaveBlocker.stop(keepAwake)
  }
  // The original may have been deleted while the model was writing.
  const fresh = getConversation(id)
  if (!fresh) return { ok: false, errore: computerTexts().errors.chatNotFound }
  const next = createConversation({ attiva: true, quadernoId: fresh.quadernoId })
  // A different title from the original, or the two look the same in the list.
  next.title = computerTexts().chat.continuedTitle(fresh.title).slice(0, 80)
  next.mode = fresh.mode
  next.model = fresh.model
  next.webSearch = fresh.webSearch
  next.tag = fresh.tag
  // ! A continued coding chat keeps its repository but starts again from «always ask».
  if (fresh.repoId) {
    next.repoId = fresh.repoId
    next.codingLevel = 'ask'
    if (fresh.codingPlan) next.codingPlan = true
  }
  next.transcript = turnsFromSummary(summary)
  next.contestoCompatto = true
  next.continuedFrom = { id: fresh.id, title: fresh.title, summary }
  saveConversation(next)
  return { ok: true }
}

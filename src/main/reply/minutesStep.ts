// «Dal verbale ai compiti»: after a meeting the answer is its summary, and under it a card with what was decided and what
// is left to do. The model reads once with a schema, in parts when it is long; no tool is added.
import { attachmentsOf, photosOf } from '../../shared/attachments'
import { partSize, splitIntoParts } from '../../shared/documentParts'
import { MINUTES_TIMEOUT_MS } from '../../shared/limits'
import {
  asksMinutes,
  carriedMinutes,
  joinedMinutes,
  meetingDay,
  minutesForModel,
  minutesPart,
  MINUTES_SCHEMA,
  MINUTES_SYSTEM,
  type MinutesPart
} from '../../shared/minutes'
import { quoteFinder } from '../../shared/quoteCheck'
import type { Settings } from '../../shared/types'
import { computerTexts } from '../language'
import { askOnce, type StreamResult } from '../ollama'
import { cardsOfBefore } from '../storage/cardsTakenBack'
import type { Live } from './live'

/** Reads the text part by part. @returns what each says, or null when one could not be read: a task would be lost */
async function readParts(live: Live, settings: Settings, name: string, text: string): Promise<MinutesPart[] | null> {
  const { controller, emit, conversation, request } = live
  const [find, day] = [quoteFinder(text), meetingDay(name, text, new Date())]
  const parts = splitIntoParts(text, partSize(live.budget))
  const words = computerTexts().activity
  const found: MinutesPart[] = []
  for (const [index, part] of parts.entries()) {
    const said = parts.length > 1 ? words.documentPart(index + 1, parts.length) : words.readingMinutes
    emit({ type: 'activity', conversationId: conversation.id, text: said })
    const raw = await askOnce(
      settings,
      request.model,
      MINUTES_SYSTEM,
      part,
      AbortSignal.any([controller.signal, AbortSignal.timeout(MINUTES_TIMEOUT_MS)]),
      MINUTES_SCHEMA
    ).catch(() => '')
    const read = controller.signal.aborted ? null : minutesPart(raw, text, find, day)
    if (!read) return null
    found.push(read)
  }
  return found
}

/**
 * Sums up a meeting, when the message asks for what it left to do and there is one text it can be about.
 *
 * @param live - the reply
 * @returns the answer, already on the draft; null when the model has to answer as usual
 */
export async function answerMinutes(live: Live): Promise<StreamResult | null> {
  const { request, conversation, documents, draft, settings, controller } = live
  if (!settings || request.mode !== 'chat' || request.unattended || conversation.automatic || request.telegram)
    return null
  if (!asksMinutes(request.text)) return null
  const { minutes } = cardsOfBefore(conversation.id, request.text, photosOf(request)[0])
  if (request.rewrite) {
    // «Più corto» is for the words: the card stays, with what was already added.
    if (minutes) draft.minutes = minutes
    return null
  }
  const before = [...conversation.messages].reverse().find((message) => attachmentsOf(message).length)
  const attached = documents.length ? documents : attachmentsOf(before)
  const [doc] = attached
  if (attached.length !== 1 || !doc.testo.trim()) return null
  const parts = await readParts(live, settings, doc.nome, doc.testo)
  if (!parts || controller.signal.aborted) return null
  const { summary, card: read } = joinedMinutes(doc.nome, parts)
  const card = carriedMinutes(read, minutes)
  const words = computerTexts().minutes
  const nothing = !card.decisions.length && !card.tasks.length
  if (!summary && nothing) return null
  if (!nothing) draft.minutes = card
  draft.content = [summary || words.answer, nothing && words.nothing].filter(Boolean).join('\n\n')
  // A long text never went in whole: what was found in it is in the answer.
  if (live.inParts) live.userTurn.content = `${live.shortRequest}\n\nDocumento «${doc.nome}»: letto a parti.`
  return { content: minutesForModel(draft.content, card), thinking: '', toolCalls: [] }
}

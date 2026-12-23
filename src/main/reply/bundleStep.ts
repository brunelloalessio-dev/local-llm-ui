// «Do it all»: asked to organise something, the model prepares everything at once with a schema, and the answer is one
// card with a tick for each thing. ! No tool is added, and nothing is done here: only the click does it.
import { asksBundle, bundleForModel, bundleFrom, BUNDLE_SCHEMA, BUNDLE_SYSTEM, withFiles } from '../../shared/bundle'
import { photosOf } from '../../shared/attachments'
import { BUNDLE_TIMEOUT_MS } from '../../shared/limits'
import { computerTexts } from '../language'
import { askOnce, type StreamResult } from '../ollama'
import { cardsOfBefore } from '../storage/cardsTakenBack'
import type { Live } from './live'

/**
 * Prepares the card, when the message asks to organise something.
 *
 * @param live - the reply
 * @returns the answer, already on the draft; null when the model has to answer as usual
 */
export async function answerBundle(live: Live): Promise<StreamResult | null> {
  const { request, conversation, documents, draft, settings, controller, emit } = live
  if (!settings || request.mode !== 'chat' || request.unattended || conversation.automatic || request.telegram)
    return null
  if (!asksBundle(request.text) || documents.length || request.procedureId || request.writingId || live.planOnly)
    return null
  if (request.rewrite) {
    // «Più corto» is for the words: the card stays.
    draft.bundle ??= cardsOfBefore(conversation.id, request.text, photosOf(request)[0]).bundle
    return null
  }
  const words = computerTexts()
  // «Redo» with something already done (`prepareTurn` put the card back): the model is not asked for the same things again.
  if (draft.bundle) {
    draft.content = words.bundle.answer
    return { content: bundleForModel(draft.content, draft.bundle), thinking: '', toolCalls: [] }
  }
  emit({ type: 'activity', conversationId: conversation.id, text: words.activity.preparing })
  const raw = await askOnce(
    settings,
    request.model,
    BUNDLE_SYSTEM,
    request.text,
    AbortSignal.any([controller.signal, AbortSignal.timeout(BUNDLE_TIMEOUT_MS)]),
    BUNDLE_SCHEMA
  ).catch(() => '')
  const made = controller.signal.aborted ? null : bundleFrom(raw, request.text, new Date())
  if (!made) return null
  draft.bundle = process.platform === 'darwin' ? made.bundle : withFiles(made.bundle)
  draft.content = made.noDay ? words.bundle.answerNoDay : words.bundle.answer
  return { content: bundleForModel(draft.content, draft.bundle), thinking: '', toolCalls: [] }
}

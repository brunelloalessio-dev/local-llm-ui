// A card the model wrote in a shape Fioca cannot read is asked again, once, with a schema it must follow.
import { brokenCard, CARD_SHAPES, cardPrompt, mendedCard } from '../../shared/cardRepair'
import { CARD_REPAIR_TIMEOUT_MS } from '../../shared/limits'
import { computerTexts } from '../language'
import { askOnce } from '../ollama'
import type { Live } from './live'

/**
 * Puts the first broken card of the answer back in shape. When the second request fails, or its data cannot be read
 * either, the answer stays as the model wrote it. An answer with good cards asks for nothing.
 *
 * ! The answer in the model's context stays as written: changing it would make Ollama read the chat again.
 *
 * @param live - the reply, with the text already as it will be shown
 */
export async function mendCard(live: Live): Promise<void> {
  const { draft, conversation, emit, settings, controller } = live
  const broken = live.coding || !settings ? null : brokenCard(draft.content)
  if (!broken || !settings) return
  emit({ type: 'activity', conversationId: conversation.id, text: computerTexts().activity.mendingCard })
  const raw = await askOnce(
    settings,
    live.request.model,
    cardPrompt(broken.kind),
    broken.code,
    AbortSignal.any([controller.signal, AbortSignal.timeout(CARD_REPAIR_TIMEOUT_MS)]),
    CARD_SHAPES[broken.kind].schema
  ).catch(() => '')
  if (controller.signal.aborted) return
  draft.content = mendedCard(broken, raw) ?? draft.content
}

// The public door of a reply: the rest of the app and the tests import from here.

import { powerSaveBlocker } from 'electron'
import type { ChatStart } from '../shared/types'
import { isPanelChat } from './sideChat'
import { getConversation, getState, setActive } from './store'
import { type Emit, finishReply } from './reply/running'
import { writeReply } from './reply/write'
import { stopAutomaticSummary, summarizeOlderPart, summarizing } from './reply/summary'
import { computerTexts } from './language'

export { replyInProgress } from './reply/running'
export { compactConversation, continueFromHere } from './reply/summary'

/** The reply in progress, so that Stop and a new message can abort it. */
let current: AbortController | null = null

/** Shown when a new reply is refused because another one is still being written. */
export const busyMessage = (): string => computerTexts().errors.busy

/** The Stop button: aborts the reply being written and a summary in progress, if any. */
export function stopChat(): void {
  current?.abort()
  summarizing?.abort()
}

/**
 * Runs one whole reply, from the user's message to the saved answer. Any earlier reply is aborted.
 * Never throws: failures reach the clients as an `error` event.
 *
 * @param emit - sends each event of the reply to every connected client
 * @param request - the message to answer, with the ids chosen by whoever sent it
 * @param options.automatico - nobody typed this chat, so it does not become the open one
 * @param options.confronto - text for the model only, after the request (the earlier runs of the automation)
 * @param options.tools - sent from the window: external programs may be used, with a yes
 */
export async function startChat(
  emit: Emit,
  request: ChatStart,
  { automatico: automatic = false, confronto: aside = '', tools = false } = {}
): Promise<void> {
  current?.abort()
  stopAutomaticSummary()
  const controller = new AbortController()
  current = controller
  // A question sent from the phone must not stop halfway because the computer goes to sleep.
  const keepAwake = powerSaveBlocker?.start('prevent-app-suspension')
  try {
    // ! A question in the panel beside a chat must not open the chat of the panel: the original stays in front.
    // ! Nor is the chat already open «opened» again: that lets go of the side chat next to it.
    if (
      !automatic &&
      !request.beside &&
      getConversation(request.conversationId) &&
      !isPanelChat(request.conversationId) &&
      getState().activeId !== request.conversationId
    ) {
      // Another device may have opened something else meanwhile: here the side chat is still next to this one.
      setActive(request.conversationId, true)
    }
    await writeReply(emit, request, controller, aside, tools)
  } catch (error) {
    emit({
      type: 'error',
      conversationId: request.conversationId,
      messageId: request.assistantId,
      message: error instanceof Error ? error.message : String(error)
    })
  } finally {
    // Whatever happens, the computer must not stay marked as busy.
    finishReply(controller)
    if (current === controller) current = null
    if (keepAwake !== undefined) powerSaveBlocker.stop(keepAwake)
  }
  // While the person reads, a chat that is nearly full gets its old part summarised.
  if (!automatic && !controller.signal.aborted && current === null)
    void summarizeOlderPart(request.conversationId).then((done) => {
      if (done) emit({ type: 'cambiato' })
    })
}

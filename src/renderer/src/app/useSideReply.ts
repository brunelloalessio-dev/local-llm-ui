import { type Dispatch, type SetStateAction } from 'react'
import { primeChimeIfOn } from '../chime'
import type { PersistedState } from '../../../shared/types'
import { isReading } from '../components/composer/attachmentReading'
import { newId } from '../newId'
import { withOutgoing } from './outgoing'
import { usePanelChat } from './usePanelChat'
import { useSideDraft } from './useSideDraft'
import type { ReplyState } from './useReplyEvents'

/**
 * The panel's own message box and answer, for a question asked on the side and for a chat opened to the side.
 * The chat of the panel is never the open one: its question and answer go into the chats on screen like any
 * other, but the open chat, its box and its notices are left alone.
 * The computer writes one answer at a time, so the panel waits while the open chat is being answered.
 *
 * @param env.state - the chats on screen
 * @param env.setState - sets them
 * @param env.reply - the answer in progress, shared with the open chat
 * @param openId - the open chat, beside which this panel stands
 * @returns the chat of the panel, its box, and what it can do
 */
export function useSideReply(
  env: { state: PersistedState | null; setState: Dispatch<SetStateAction<PersistedState | null>>; reply: ReplyState },
  openId: string | null | undefined
) {
  const { state, setState, reply } = env
  const panel = usePanelChat(state, openId)
  const { chat, kind } = panel
  const { box, change, leaves } = useSideDraft(chat?.id ?? '')
  const streaming = reply.streaming
  const answering = Boolean(chat && streaming?.conversationId === chat.id)

  /**
   * Sends what is in the box to the side chat.
   *
   * @param text - the question; when omitted, what is in the box
   */
  function send(text?: string) {
    const content = (text ?? box.text).trim()
    const { images, documents } = box
    if (!chat || !state || reply.streaming || isReading()) return
    if (!content && !images.length && !documents.length) return
    // Still inside the click or the key press: later a phone would refuse to make a sound.
    primeChimeIfOn()
    const userId = newId()
    const assistantId = newId()
    const model = chat.model || state.settings.defaultModel
    leaves(assistantId, { ...box, text: content })
    reply.setNotice('')
    reply.follow(chat.id, assistantId)
    setState((current) => {
      const next = withOutgoing(current, {
        conversation: chat,
        conversationId: chat.id,
        mode: chat.mode,
        model,
        webSearch: chat.webSearch,
        content,
        docs: documents,
        userId,
        assistantId,
        attached: images
      })
      // ! The side chat is not opened: the open chat stays in front.
      return next && current ? { ...next, activeId: current.activeId } : next
    })
    window.lume.startChat({
      conversationId: chat.id,
      userId,
      assistantId,
      text: content,
      image: images[0],
      images: images.length ? images : undefined,
      documenti: documents.length ? documents : undefined,
      mode: chat.mode,
      model,
      webSearch: chat.webSearch,
      beside: true
    })
  }

  /** Keeps the side chat: it becomes an ordinary chat, titled by its first question, and opens. */
  function keep() {
    if (!chat || answering) return
    void window.lume.tieniMargine(chat.id).then((snapshot) => reply.mergeSnapshot(snapshot, snapshot.activeId))
  }

  /**
   * Closes the panel. A side question is thrown away, it was only ever in memory; a chat opened to the side
   * only leaves the panel, and an answer on its way goes on.
   *
   * @returns once the computer has answered
   */
  async function close(): Promise<void> {
    if (!chat) return
    if (kind === 'beside') return panel.closeBeside()
    if (answering) window.lume.stopChat()
    reply.mergeSnapshot(await window.lume.deleteConversation(chat.id))
  }

  return {
    chat,
    kind,
    openBeside: panel.openBeside,
    box,
    change,
    send,
    close,
    keep,
    // Nothing to keep before the first question.
    canKeep: Boolean(chat?.messages.some((message) => message.role === 'user')),
    stop: () => window.lume.stopChat(),
    answering,
    // The computer answers one thing at a time: while the open chat is being answered the panel waits.
    waiting: Boolean(streaming) && !answering,
    activity: answering ? reply.activity : '',
    streamingMessageId: answering ? (streaming?.messageId ?? null) : null
  }
}

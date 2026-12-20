import { useState, type Dispatch, type SetStateAction } from 'react'
import { primeChimeIfOn } from '../chime'
import { sideChatOf } from '../../../shared/sideChat'
import type { PersistedState } from '../../../shared/types'
import { newId } from '../newId'
import { withOutgoing } from './outgoing'
import type { ReplyState } from './useReplyEvents'

/**
 * The panel's own message box and answer. The side chat is never the open chat: its question and answer go
 * into the chats on screen like any other, but the open chat, its box and its notices are left alone.
 * The computer writes one answer at a time, so the panel waits while the open chat is being answered.
 *
 * @param env.state - the chats on screen
 * @param env.setState - sets them
 * @param env.reply - the answer in progress, shared with the open chat
 * @param openId - the open chat, whose side chat this panel shows
 * @returns the side chat, its box, and what it can do
 */
export function useSideReply(
  env: { state: PersistedState | null; setState: Dispatch<SetStateAction<PersistedState | null>>; reply: ReplyState },
  openId: string | null | undefined
) {
  const { state, setState, reply } = env
  const [draft, setDraft] = useState('')
  const chat = sideChatOf(state, openId)
  const streaming = reply.streaming
  const answering = Boolean(chat && streaming?.conversationId === chat.id)

  /**
   * Sends what is in the box to the side chat.
   *
   * @param text - the question; when omitted, what is in the box
   */
  function send(text?: string) {
    const content = (text ?? draft).trim()
    if (!chat || !state || !content || reply.streaming) return
    // Still inside the click or the key press: later a phone would refuse to make a sound.
    primeChimeIfOn()
    const userId = newId()
    const assistantId = newId()
    const model = chat.model || state.settings.defaultModel
    setDraft('')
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
        docs: [],
        userId,
        assistantId,
        attached: []
      })
      // ! The side chat is not opened: the open chat stays in front.
      return next && current ? { ...next, activeId: current.activeId } : next
    })
    window.lume.startChat({
      conversationId: chat.id,
      userId,
      assistantId,
      text: content,
      mode: chat.mode,
      model,
      webSearch: chat.webSearch
    })
  }

  /** Keeps the side chat: it becomes an ordinary chat, titled by its first question, and opens. */
  function keep() {
    if (!chat || answering) return
    void window.lume.tieniMargine(chat.id).then((snapshot) => reply.mergeSnapshot(snapshot, snapshot.activeId))
  }

  /** Throws the side chat away: it was only ever in memory. */
  function close() {
    if (!chat) return
    if (answering) window.lume.stopChat()
    void window.lume.deleteConversation(chat.id).then((snapshot) => reply.mergeSnapshot(snapshot))
  }

  return {
    chat,
    draft,
    setDraft,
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

/** What `useSideReply` returns. */
export type SideReply = ReturnType<typeof useSideReply>

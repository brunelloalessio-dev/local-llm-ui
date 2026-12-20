import {
  useCallback,
  useInsertionEffect,
  useRef,
  useState,
  type Dispatch,
  type RefObject,
  type SetStateAction
} from 'react'
import { chimeIfOn } from '../chime'
import { setEntry, appendChunk } from '../../../shared/streamChunks'
import { stayOn } from '../../../shared/keepActiveChat'
import type { Composer } from './useComposer'
import type { ChatEvent, PersistedState } from '../../../shared/types'
import { type SentMessage, type Pending, patchMessage, replaceConversation } from './conversationState'
import { saysUnreachable } from '../../../shared/connectionWords'

/**
 * The answer being written, as this screen follows it: events from the computer go into the state.
 * ! `applyEvent` is subscribed once, so it may only use setters, refs and stable callbacks.
 *
 * @param setState Sets the chats and settings shown on screen.
 * @param composer The message box; only its functions are used, because they never change.
 * @param setDisconnected Says that the computer is out of reach.
 * @param lastSent The message just sent, until its answer ends.
 * @param waitingRef The message to send again once reconnected.
 * @param resent True from when a waiting message is sent again until its answer ends.
 * @returns The notice, the answer in progress, the activity line and the functions that feed them.
 */
export function useReplyEvents({
  setState,
  composer,
  setDisconnected,
  lastSent: lastSentRef,
  waitingRef,
  resent: resentRef
}: {
  setState: Dispatch<SetStateAction<PersistedState | null>>
  composer: Composer
  setDisconnected: (value: boolean) => void
  lastSent: RefObject<SentMessage | null>
  waitingRef: RefObject<SentMessage | null>
  resent: RefObject<boolean>
}) {
  const [notice, setNotice] = useState('')
  const [streaming, setStreaming] = useState<{ conversationId: string; messageId: string } | null>(null)
  const [activity, setActivity] = useState('')
  const pending = useRef<Pending | null>(null)
  const frame = useRef(0)
  const streamingRef = useRef(streaming)
  // * After drawing, before any effect; `endReply` also clears it at once, without waiting for the screen.
  useInsertionEffect(() => {
    streamingRef.current = streaming
  })

  /**
   * Takes a new state from the computer, keeping the screen's own copy of the chat being answered,
   * which is further ahead.
   *
   * @param snapshot State read from the computer.
   * @param openId Chat to show. Without it, stay on the one being looked at.
   */
  const mergeSnapshot = useCallback((snapshot: PersistedState, openId?: string | null) => {
    setState((current) => {
      const next = stayOn(snapshot, openId ?? current?.activeId)
      const live = streamingRef.current
      if (!current || !live) return next
      return {
        ...next,
        conversations: next.conversations.map((conversation) => {
          if (conversation.id !== live.conversationId) return conversation
          return current.conversations.find((item) => item.id === conversation.id) ?? conversation
        })
      }
    })
    // oxlint-disable-next-line react-hooks/exhaustive-deps -- a ref or setter handed in from outside never changes
  }, [])

  /** Adds the buffered text to its message. */
  const flush = useCallback(() => {
    frame.current = 0
    const extra = pending.current
    pending.current = null
    if (!extra || (!extra.content && !extra.thinking)) return
    setState((current) => {
      if (!current) return current
      return {
        ...current,
        conversations: current.conversations.map((conversation) => {
          if (conversation.id !== extra.conversationId) return conversation
          return {
            ...conversation,
            messages: conversation.messages.map((message) =>
              message.id === extra.messageId
                ? {
                    ...message,
                    content: appendChunk(message.content, extra.content, extra.da),
                    thinking: extra.thinking
                      ? appendChunk(message.thinking || '', extra.thinking, extra.daThinking)
                      : message.thinking
                  }
                : message
            )
          }
        })
      }
    })
    // oxlint-disable-next-line react-hooks/exhaustive-deps -- a ref or setter handed in from outside never changes
  }, [])

  /**
   * Buffers a piece of the answer and draws at the next frame: redrawing at every word is too slow.
   *
   * @param conversationId Chat being answered.
   * @param messageId Message being written.
   * @param kind `content` for the answer, `thinking` for the reasoning.
   * @param delta The new text.
   * @param from Position of the new text in the full one, if known.
   */
  const queue = useCallback(
    (conversationId: string, messageId: string, kind: 'content' | 'thinking', delta: string, from?: number) => {
      const offsetKey = kind === 'content' ? 'da' : 'daThinking'
      const current = pending.current
      const skips =
        current && current[kind] && from !== undefined && from !== (current[offsetKey] ?? 0) + current[kind].length
      // A piece that does not follow on from the buffered ones cannot be glued to them.
      if (!current || current.messageId !== messageId || skips) {
        if (current) flush()
        pending.current = { conversationId, messageId, content: '', thinking: '' }
      }
      if (!pending.current![kind]) pending.current![offsetKey] = from
      pending.current![kind] += delta
      if (!frame.current) frame.current = requestAnimationFrame(flush)
    },
    [flush]
  )

  /**
   * If the computer is already writing, the screen notices and follows.
   *
   * @param snapshot State read from the computer.
   */
  function adoptReply(snapshot: PersistedState) {
    const running = snapshot.inCorso ?? null
    streamingRef.current = running
    setStreaming(running)
    setActivity(running ? 'Scrivo…' : '')
  }

  /** Reads everything again, staying on the chat being looked at. */
  function resync() {
    void window.lume
      .getState()
      .then((snapshot) => {
        pending.current = null
        setState((current) => stayOn(snapshot, current?.activeId))
        adoptReply(snapshot)
      })
      .catch(() => undefined)
  }

  /**
   * Says whether an event is about the answer this screen is following.
   *
   * @param conversationId Chat of the event.
   * @returns True if it is.
   */
  function isFollowed(conversationId: string): boolean {
    return streamingRef.current?.conversationId === conversationId
  }

  /**
   * Starts following an answer this screen is about to ask for, at once and not after the next draw.
   *
   * @param conversationId Chat being answered.
   * @param messageId Message about to be written.
   */
  function follow(conversationId: string, messageId: string) {
    const running = { conversationId, messageId }
    streamingRef.current = running
    setStreaming(running)
    setActivity('Attendo il modello…')
  }

  /** Clears everything that belongs to the answer in progress. */
  function endReply() {
    pending.current = null
    resentRef.current = false
    streamingRef.current = null
    setStreaming(null)
    setActivity('')
    setNotice('')
  }

  /**
   * Puts a tool trace on its message.
   *
   * @param event The trace and where it goes.
   */
  function applyTrace(event: Extract<ChatEvent, { type: 'trace' }>) {
    setState((current) => {
      if (!current) return current
      return {
        ...current,
        conversations: current.conversations.map((conversation) => {
          if (conversation.id !== event.conversationId) return conversation
          return {
            ...conversation,
            messages: conversation.messages.map((message) =>
              message.id === event.messageId
                ? { ...message, traces: setEntry(message.traces || [], event.trace, event.indice) }
                : message
            )
          }
        })
      }
    })
  }

  /**
   * Shows or removes the card of a call waiting for a yes.
   *
   * @param event The call, or its end.
   */
  function applyAsk(event: Extract<ChatEvent, { type: 'ask' }>) {
    setState((current) =>
      patchMessage(current, event.conversationId, event.messageId, (message) => ({ ...message, toolAsk: event.ask }))
    )
  }

  /**
   * Turns the Web button off while the answer that switched it off goes on.
   *
   * @param event The chat.
   */
  function applyWebOff(event: Extract<ChatEvent, { type: 'webOff' }>) {
    setState(
      (current) =>
        current && {
          ...current,
          conversations: current.conversations.map((conversation) =>
            conversation.id === event.conversationId ? { ...conversation, webSearch: false } : conversation
          )
        }
    )
  }

  /**
   * Puts the follow-ups and the proposed facts on the answer, and the title on the chat.
   *
   * @param event The tail of a reply.
   */
  function applyTail(event: Extract<ChatEvent, { type: 'coda' }>) {
    setState((current) => {
      const updated = patchMessage(current, event.conversationId, event.messageId, (message) => ({
        ...message,
        seguiti: event.seguiti,
        memoria:
          event.memoria.length && !message.memoria
            ? { righe: event.memoria, stato: 'proposta' as const }
            : message.memoria
      }))
      if (!updated || !event.titolo) return updated
      const title = event.titolo
      return {
        ...updated,
        conversations: updated.conversations.map((conversation) =>
          conversation.id === event.conversationId ? { ...conversation, title: title } : conversation
        )
      }
    })
  }

  /**
   * An answer that failed. A busy computer puts the message back in the box; a lost one waits
   * to be sent again.
   *
   * @param event The error.
   */
  function applyFailure(event: Extract<ChatEvent, { type: 'error' }>) {
    if (event.occupato) {
      // The message did not get in: it goes back to the box, and the screen follows the answer in progress.
      const sent = lastSentRef.current
      lastSentRef.current = null
      endReply()
      if (sent) composer.fill(sent.text, sent.images, sent.documenti, sent.procedure ?? null)
      setNotice(event.message)
      resync()
      return
    }
    if (isFollowed(event.conversationId)) endReply()
    // It never reached the computer: keep it and send it once reconnected.
    if (event.perso && lastSentRef.current) {
      const sent = lastSentRef.current
      lastSentRef.current = null
      waitingRef.current = sent
      composer.setWaiting(true)
      composer.fill(sent.text, sent.images, sent.documenti, sent.procedure ?? null)
      setDisconnected(true)
      return
    }
    if (window.lume.kind === 'remote' && saysUnreachable(event.message)) setDisconnected(true)
    if (event.conversation) {
      setState((current) => replaceConversation(current, event.conversation!))
      return
    }
    setState((current) =>
      patchMessage(current, event.conversationId, event.messageId, (message) => ({
        ...message,
        error: event.message
      }))
    )
  }

  /**
   * Applies one event of the computer to the screen.
   *
   * @param event Start, piece of text, activity, end, error or a request to read again.
   */
  function applyEvent(event: ChatEvent) {
    if (event.type === 'risincronizza') {
      resync()
      return
    }
    if (event.type === 'cambiato') {
      void window.lume
        .getState()
        .then(mergeSnapshot)
        .catch(() => undefined)
      return
    }
    if (event.type === 'inizio') {
      setState((current) => replaceConversation(current, event.conversation))
      if (!streamingRef.current) {
        const running = { conversationId: event.conversation.id, messageId: event.messageId }
        streamingRef.current = running
        setStreaming(running)
        setActivity('Scrivo…')
      }
      return
    }
    if (event.type === 'token') {
      queue(event.conversationId, event.messageId, 'content', event.delta, event.da)
      return
    }
    if (event.type === 'thinking') {
      queue(event.conversationId, event.messageId, 'thinking', event.delta, event.da)
      return
    }
    if (event.type === 'activity') {
      setActivity(event.text)
      return
    }
    // What follows changes the message itself: first draw the text still buffered.
    if (frame.current) {
      cancelAnimationFrame(frame.current)
      flush()
    }
    if (event.type === 'trace') {
      applyTrace(event)
      return
    }
    if (event.type === 'plan') {
      setState((current) =>
        patchMessage(current, event.conversationId, event.messageId, (message) => ({ ...message, plan: event.plan }))
      )
      return
    }
    if (event.type === 'webOff') {
      applyWebOff(event)
      return
    }
    if (event.type === 'ask') {
      applyAsk(event)
      return
    }
    if (event.type === 'codingAsk') {
      setState((current) =>
        patchMessage(current, event.conversationId, event.messageId, (message) => ({
          ...message,
          codingAsk: event.ask
        }))
      )
      return
    }
    if (event.type === 'coda') {
      applyTail(event)
      return
    }
    if (event.type === 'done' || event.type === 'aborted') {
      if (isFollowed(event.conversation.id)) {
        lastSentRef.current = null
        endReply()
        if (event.type === 'done') chimeIfOn()
      }
      setState((current) => replaceConversation(current, event.conversation))
      return
    }
    if (event.type === 'error') applyFailure(event)
  }

  return {
    notice,
    setNotice,
    streaming,
    setStreaming,
    streamingRef,
    activity,
    setActivity,
    frame,
    mergeSnapshot,
    adoptReply,
    follow,
    applyEvent
  }
}

/** What `useReplyEvents` returns. */
export type ReplyState = ReturnType<typeof useReplyEvents>

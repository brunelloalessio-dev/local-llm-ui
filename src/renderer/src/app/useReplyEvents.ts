import { useCallback, useRef, useState, type Dispatch, type RefObject, type SetStateAction } from 'react'
import { setEntry, appendChunk } from '../../../shared/streamChunks'
import { stayOn } from '../../../shared/keepActiveChat'
import type { ChatEvent, Attachment, PersistedState } from '../../../shared/types'
import { type Attesa, type Pending, patchMessage, replaceConversation } from './conversationState'

/**
 * The answer being written, as this screen follows it: events from the computer go into the state.
 * ! `applyEvent` is subscribed once, so it may only use setters, refs and stable callbacks.
 *
 * @param setState Sets the chats and settings shown on screen.
 * @param setDraft Sets the text in the message box.
 * @param setFoto Sets the attached photo.
 * @param setDocumenti Sets the attached documents.
 * @param setAttesa Says that a message is waiting for the computer to come back.
 * @param setScollegato Says that the computer is out of reach.
 * @param ultimoInvio The message just sent, until its answer ends.
 * @param attesaRef The message to send again once reconnected.
 * @param invioPartito True from when a waiting message is sent again until its answer ends.
 * @returns The notice, the answer in progress, the activity line and the functions that feed them.
 */
export function useReplyEvents({
  setState,
  setDraft,
  setFoto,
  setDocumenti,
  setAttesa,
  setScollegato,
  ultimoInvio,
  attesaRef,
  invioPartito
}: {
  setState: Dispatch<SetStateAction<PersistedState | null>>
  setDraft: (value: string) => void
  setFoto: (value: string | null) => void
  setDocumenti: (value: Attachment[]) => void
  setAttesa: (value: boolean) => void
  setScollegato: (value: boolean) => void
  ultimoInvio: RefObject<Attesa | null>
  attesaRef: RefObject<Attesa | null>
  invioPartito: RefObject<boolean>
}) {
  const [avviso, setAvviso] = useState('')
  const [streaming, setStreaming] = useState<{ conversationId: string; messageId: string } | null>(null)
  const [activity, setActivity] = useState('')
  const pending = useRef<Pending | null>(null)
  const frame = useRef(0)
  const streamingRef = useRef(streaming)
  streamingRef.current = streaming

  /**
   * Takes a new state from the computer, keeping the screen's own copy of the chat being answered,
   * which is further ahead.
   *
   * @param snapshot State read from the computer.
   * @param apri Chat to show. Without it, stay on the one being looked at.
   */
  const mergeSnapshot = useCallback((snapshot: PersistedState, apri?: string | null) => {
    setState((current) => {
      const visto = stayOn(snapshot, apri ?? current?.activeId)
      const live = streamingRef.current
      if (!current || !live) return visto
      return {
        ...visto,
        conversations: visto.conversations.map((conversation) => {
          if (conversation.id !== live.conversationId) return conversation
          return current.conversations.find((item) => item.id === conversation.id) ?? conversation
        })
      }
    })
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
  }, [])

  /**
   * Buffers a piece of the answer and draws at the next frame: redrawing at every word is too slow.
   *
   * @param conversationId Chat being answered.
   * @param messageId Message being written.
   * @param kind `content` for the answer, `thinking` for the reasoning.
   * @param delta The new text.
   * @param da Position of the new text in the full one, if known.
   */
  const queue = useCallback(
    (conversationId: string, messageId: string, kind: 'content' | 'thinking', delta: string, da?: number) => {
      const dove = kind === 'content' ? 'da' : 'daThinking'
      const current = pending.current
      const salta =
        current && current[kind] && da !== undefined && da !== (current[dove] ?? 0) + current[kind].length
      // A piece that does not follow on from the buffered ones cannot be glued to them.
      if (!current || current.messageId !== messageId || salta) {
        if (current) flush()
        pending.current = { conversationId, messageId, content: '', thinking: '' }
      }
      if (!pending.current![kind]) pending.current![dove] = da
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
  function adotta(snapshot: PersistedState) {
    const corso = snapshot.inCorso ?? null
    streamingRef.current = corso
    setStreaming(corso)
    setActivity(corso ? 'Scrivo…' : '')
  }

  /** Reads everything again, staying on the chat being looked at. */
  function riallinea() {
    void window.lume
      .getState()
      .then((snapshot) => {
        pending.current = null
        setState((current) => stayOn(snapshot, current?.activeId))
        adotta(snapshot)
      })
      .catch(() => undefined)
  }

  /**
   * Says whether an event is about the answer this screen is following.
   *
   * @param conversationId Chat of the event.
   * @returns True if it is.
   */
  function seguita(conversationId: string): boolean {
    return streamingRef.current?.conversationId === conversationId
  }

  /** Clears everything that belongs to the answer in progress. */
  function chiudiRisposta() {
    pending.current = null
    invioPartito.current = false
    streamingRef.current = null
    setStreaming(null)
    setActivity('')
    setAvviso('')
  }

  /**
   * Applies one event of the computer to the screen.
   *
   * @param event Start, piece of text, activity, end, error or a request to read again.
   */
  function applyEvent(event: ChatEvent) {
    if (event.type === 'risincronizza') {
      riallinea()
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
        const corso = { conversationId: event.conversation.id, messageId: event.messageId }
        streamingRef.current = corso
        setStreaming(corso)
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
      return
    }
    if (event.type === 'coda') {
      setState((current) => {
        const nuovo = patchMessage(current, event.conversationId, event.messageId, (message) => ({
          ...message,
          seguiti: event.seguiti,
          memoria: event.memoria.length ? { righe: event.memoria, stato: 'proposta' as const } : message.memoria
        }))
        if (!nuovo || !event.titolo) return nuovo
        const titolo = event.titolo
        return {
          ...nuovo,
          conversations: nuovo.conversations.map((conversation) =>
            conversation.id === event.conversationId ? { ...conversation, title: titolo } : conversation
          )
        }
      })
      return
    }
    if (event.type === 'done' || event.type === 'aborted') {
      if (seguita(event.conversation.id)) {
        ultimoInvio.current = null
        chiudiRisposta()
      }
      setState((current) => replaceConversation(current, event.conversation))
      return
    }
    if (event.type === 'error') {
      if (event.occupato) {
        // The message did not get in: it goes back to the box, and the screen follows the answer in progress.
        const invio = ultimoInvio.current
        ultimoInvio.current = null
        chiudiRisposta()
        if (invio) {
          setDraft(invio.text)
          setFoto(invio.image)
          setDocumenti(invio.documenti)
        }
        setAvviso(event.message)
        riallinea()
        return
      }
      if (seguita(event.conversationId)) chiudiRisposta()
      // It never reached the computer: keep it and send it once reconnected.
      if (event.perso && ultimoInvio.current) {
        const invio = ultimoInvio.current
        ultimoInvio.current = null
        attesaRef.current = invio
        setAttesa(true)
        setDraft(invio.text)
        setFoto(invio.image)
        setDocumenti(invio.documenti)
        setScollegato(true)
        return
      }
      // ! These words are matched against the Italian error messages: change them together.
      if (window.lume.kind === 'remote' && /Non raggiungo|si è interrotta/.test(event.message)) {
        setScollegato(true)
      }
      if (event.conversation) {
        setState((current) => replaceConversation(current, event.conversation!))
        return
      }
      setState((current) => patchMessage(current, event.conversationId, event.messageId, (message) => ({ ...message, error: event.message })))
    }
  }

  return {
    avviso,
    setAvviso,
    streaming,
    setStreaming,
    streamingRef,
    activity,
    setActivity,
    frame,
    mergeSnapshot,
    adotta,
    applyEvent
  }
}

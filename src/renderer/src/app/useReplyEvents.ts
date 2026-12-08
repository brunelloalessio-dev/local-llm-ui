import { useCallback, useRef, useState, type Dispatch, type RefObject, type SetStateAction } from 'react'
import { mettiVoce, unisciPezzo } from '../../../shared/pezzi'
import { restaSu } from '../../../shared/schermo'
import type { ChatEvent, Documento, PersistedState } from '../../../shared/types'
import { type Attesa, type Pending, patchMessage, replaceConversation } from './conversationState'

/**
 * The answer being written, as this screen follows it: events from the computer go into the state.
 * `applyEvent` is subscribed once, so it may only use setters, refs and stable callbacks.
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
  setDocumenti: (value: Documento[]) => void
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

  /** `apri`: la chat da mostrare. Senza, si resta su quella che si sta guardando. */
  const mergeSnapshot = useCallback((snapshot: PersistedState, apri?: string | null) => {
    setState((current) => {
      const visto = restaSu(snapshot, apri ?? current?.activeId)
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
                    content: unisciPezzo(message.content, extra.content, extra.da),
                    thinking: extra.thinking
                      ? unisciPezzo(message.thinking || '', extra.thinking, extra.daThinking)
                      : message.thinking
                  }
                : message
            )
          }
        })
      }
    })
  }, [])

  const queue = useCallback(
    (conversationId: string, messageId: string, kind: 'content' | 'thinking', delta: string, da?: number) => {
      const dove = kind === 'content' ? 'da' : 'daThinking'
      const current = pending.current
      const salta =
        current && current[kind] && da !== undefined && da !== (current[dove] ?? 0) + current[kind].length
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

  /** Se il Mac sta già scrivendo, lo schermo se ne accorge e segue. */
  function adotta(snapshot: PersistedState) {
    const corso = snapshot.inCorso ?? null
    streamingRef.current = corso
    setStreaming(corso)
    setActivity(corso ? 'Scrivo…' : '')
  }

  /** Rilegge tutto, restando sulla chat che si sta guardando. */
  function riallinea() {
    void window.lume
      .getState()
      .then((snapshot) => {
        pending.current = null
        setState((current) => restaSu(snapshot, current?.activeId))
        adotta(snapshot)
      })
      .catch(() => undefined)
  }

  /** Vero se l'evento riguarda la risposta che lo schermo sta seguendo. */
  function seguita(conversationId: string): boolean {
    return streamingRef.current?.conversationId === conversationId
  }

  function chiudiRisposta() {
    pending.current = null
    invioPartito.current = false
    streamingRef.current = null
    setStreaming(null)
    setActivity('')
    setAvviso('')
  }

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
                  ? { ...message, traces: mettiVoce(message.traces || [], event.trace, event.indice) }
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
        // Il messaggio non è entrato: torna nel riquadro e si segue la risposta che c'è.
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

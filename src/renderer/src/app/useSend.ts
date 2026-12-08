import { useRef, type Dispatch, type RefObject, type SetStateAction } from 'react'
import { conDocumenti, documentiDi } from '../../../shared/allegati'
import { linguaDa, TESTI } from '../../../shared/lingue/index'
import { quadernoBase } from '../../../shared/quaderni'
import { restaSu } from '../../../shared/schermo'
import type { Conversation, Documento, Mode, PersistedState, Versione } from '../../../shared/types'
import { allegaLetti } from '../dalComputer'
import { nuovoId } from '../nuovoId'
import type { Attesa } from './conversationState'

type Streaming = { conversationId: string; messageId: string } | null

/** Sending a message, and taking the last turn back to edit or retry it. */
export function useSend({
  state,
  setState,
  active,
  draft,
  setDraft,
  foto,
  setFoto,
  documenti,
  setDocumenti,
  idleMode,
  idleSearch,
  streaming,
  setStreaming,
  streamingRef,
  setActivity,
  setAvviso,
  setAttesa,
  setSuggerimento,
  attesaRef,
  ultimoInvio,
  mergeSnapshot
}: {
  state: PersistedState | null
  setState: Dispatch<SetStateAction<PersistedState | null>>
  active: Conversation | null
  draft: string
  setDraft: (value: string) => void
  foto: string | null
  setFoto: (value: string | null) => void
  documenti: Documento[]
  setDocumenti: (value: Documento[]) => void
  idleMode: Mode
  idleSearch: boolean
  streaming: Streaming
  setStreaming: (value: Streaming) => void
  streamingRef: RefObject<Streaming>
  setActivity: (value: string) => void
  setAvviso: (value: string) => void
  setAttesa: (value: boolean) => void
  setSuggerimento: (value: string) => void
  attesaRef: RefObject<Attesa | null>
  ultimoInvio: RefObject<Attesa | null>
  mergeSnapshot: (snapshot: PersistedState, apri?: string | null) => void
}) {
  const guardandoRef = useRef(false)

  async function send(
    text?: string,
    source?: PersistedState,
    image?: string | null,
    documentiAllegati?: Documento[] | null,
    versioni?: Versione[]
  ) {
    let allegata = image === undefined ? foto : image
    let docs = documentiAllegati === undefined ? documenti : documentiAllegati || []
    const content = (text ?? draft).trim()
    const base = source ?? state
    if ((!content && !allegata && !docs.length) || streaming || !base) return
    // Solo da quello che si scrive nel riquadro: un suggerimento del modello non apre file.
    if (text === undefined && content && window.lume.guardaPercorsi) {
      if (guardandoRef.current) return
      guardandoRef.current = true
      try {
        const gia = { documenti: docs.map((doc) => doc.nome), foto: Boolean(allegata) }
        const modello = base.conversations.find((item) => item.id === base.activeId)?.model || base.settings.defaultModel
        const letti = await window.lume.guardaPercorsi(content, gia, modello)
        if (letti.esito === 'annulla') return
        if (letti.esito === 'errore') return setSuggerimento(letti.errore)
        if (letti.esito === 'letti') {
          const uniti = await allegaLetti(letti.elementi, allegata, docs, TESTI[linguaDa(base.settings.lingua, navigator.language)].allegati)
          allegata = uniti.foto
          docs = uniti.documenti
        }
      } catch (error) {
        return setSuggerimento(error instanceof Error ? error.message : 'Non riesco a leggere quel file.')
      } finally {
        guardandoRef.current = false
      }
    }
    let conversation = base.conversations.find((item) => item.id === base.activeId) ?? null
    if (!conversation) {
      const snapshot = await window.lume.createConversation(quadernoBase(base.settings.quaderni).id)
      conversation = snapshot.conversations.find((item) => item.id === snapshot.activeId) ?? null
      if (conversation) setState(snapshot)
    }
    if (!conversation) return
    const mode = conversation?.mode ?? idleMode
    const webSearch = conversation?.webSearch ?? idleSearch
    const model = conversation?.model || base.settings.defaultModel
    const userId = nuovoId()
    const assistantId = nuovoId()
    const conversationId = conversation.id
    setDraft('')
    setFoto(null)
    setDocumenti([])
    setSuggerimento('')
    setAttesa(false)
    attesaRef.current = null
    ultimoInvio.current = { conversationId, text: content, image: allegata, documenti: docs }
    setAvviso('')
    streamingRef.current = { conversationId, messageId: assistantId }
    setStreaming({ conversationId, messageId: assistantId })
    setActivity('Attendo il modello…')
    setState((current) => {
      const origin = source ?? current
      if (!origin) return current
      const exists = origin.conversations.some((item) => item.id === conversationId)
      const list = exists ? origin.conversations : [conversation, ...origin.conversations]
      return {
        ...(current ?? origin),
        settings: origin.settings,
        activeId: conversationId,
        conversations: list.map((item) =>
          item.id === conversationId
            ? {
                ...item,
                mode,
                model,
                webSearch,
                title: item.title === 'Nuova chat' ? (content || docs[0]?.nome || 'Foto').replace(/\s+/g, ' ').trim().slice(0, 48) : item.title,
                messages: [
                  ...item.messages,
                  {
                    id: userId,
                    role: 'user' as const,
                    content,
                    image: allegata || undefined,
                    ...conDocumenti(docs)
                  },
                  {
                    id: assistantId,
                    role: 'assistant' as const,
                    content: '',
                    traces: [],
                    versioni: versioni?.length ? versioni : undefined
                  }
                ]
              }
            : item
        )
      }
    })
    window.lume.startChat({
      conversationId,
      userId,
      assistantId,
      text: content,
      image: allegata || undefined,
      documenti: docs.length ? docs : undefined,
      versioni: versioni?.length ? versioni : undefined,
      mode,
      model,
      webSearch
    })
  }

  async function editLast() {
    if (!active || streaming) return
    const result = await window.lume.rewindLastTurn(active.id)
    mergeSnapshot(result.state, active.id)
    setDraft(result.text || '')
    setFoto(result.image)
    setDocumenti(documentiDi(result))
  }

  async function retryLast() {
    if (!active || streaming) return
    const ultima = [...active.messages].reverse().find((message) => message.role === 'assistant')
    const tenute = [
      ...(ultima?.versioni || []),
      ultima && (ultima.content || ultima.error)
        ? { content: ultima.content, thinking: ultima.thinking, traces: ultima.traces, ragionato: ultima.ragionato, error: ultima.error }
        : null
    ].filter((item): item is Versione => Boolean(item && (item.content || item.error))).slice(-2)
    const result = await window.lume.rewindLastTurn(active.id)
    // La risposta si rifà in questa chat, anche se un altro dispositivo intanto ne guarda un'altra.
    const base = restaSu(result.state, active.id)
    const docs = documentiDi(result)
    if (!result.text && !result.image && !docs.length) {
      setState(base)
      return
    }
    await send(result.text || '', base, result.image, docs, tenute)
  }

  return { send, editLast, retryLast }
}

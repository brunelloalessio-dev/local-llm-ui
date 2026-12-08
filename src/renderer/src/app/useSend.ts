import { useRef, type Dispatch, type RefObject, type SetStateAction } from 'react'
import { withAttachments, attachmentsOf } from '../../../shared/attachments'
import { linguaDa, TESTI } from '../../../shared/lingue/index'
import { baseNotebook } from '../../../shared/notebooks'
import { stayOn } from '../../../shared/keepActiveChat'
import type { Conversation, Attachment, Mode, PersistedState, ReplyVersion } from '../../../shared/types'
import { attachFromComputer } from '../computerAttachments'
import { newId } from '../newId'
import type { Attesa } from './conversationState'

/** The answer being written, if any. */
type Streaming = { conversationId: string; messageId: string } | null

/**
 * Sending a message, and taking the last turn back to edit or retry it.
 *
 * @param state Chats and settings on screen, null while loading.
 * @param setState Sets them.
 * @param active The open chat, null before the first message of a new one.
 * @param draft Text in the message box, with `setDraft`.
 * @param foto Attached photo, with `setFoto`.
 * @param documenti Attached documents, with `setDocumenti`.
 * @param idleMode Mode chosen before the chat exists.
 * @param idleSearch Web search chosen before the chat exists.
 * @param streaming Answer in progress, with `setStreaming` and `streamingRef`.
 * @param setActivity Sets the line that says what the model is doing.
 * @param setAvviso Sets the notice about the answer.
 * @param setAttesa Says that a message is waiting for the computer.
 * @param setSuggerimento Sets the hint or error shown to the user.
 * @param attesaRef The message waiting to be sent again.
 * @param ultimoInvio The message just sent, until its answer ends.
 * @param mergeSnapshot Takes a new state from the computer.
 * @returns `send`, `editLast` and `retryLast`.
 */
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
  documenti: Attachment[]
  setDocumenti: (value: Attachment[]) => void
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
  // True while the files named in a message are being read, so a second Enter does not send twice.
  const guardandoRef = useRef(false)

  /**
   * Sends a message: shows it at once with an empty answer under it, then asks the computer.
   * Does nothing while another answer is being written.
   *
   * @param text Text to send; when omitted, what is in the message box.
   * @param source State to start from, when the one on screen is out of date.
   * @param image Photo to send; omitted means the attached one, null means none.
   * @param documentiAllegati Documents to send; omitted means the attached ones, null means none.
   * @param versioni Earlier answers to keep, when retrying.
   * @example void send('Hello', undefined, null, null) // text only
   */
  async function send(
    text?: string,
    source?: PersistedState,
    image?: string | null,
    documentiAllegati?: Attachment[] | null,
    versioni?: ReplyVersion[]
  ) {
    let allegata = image === undefined ? foto : image
    let docs = documentiAllegati === undefined ? documenti : documentiAllegati || []
    const content = (text ?? draft).trim()
    const base = source ?? state
    if ((!content && !allegata && !docs.length) || streaming || !base) return
    // ! Only for what is typed in the box: a suggestion from the model must never open files.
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
          const uniti = await attachFromComputer(letti.elementi, allegata, docs, TESTI[linguaDa(base.settings.lingua, navigator.language)].allegati)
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
      const snapshot = await window.lume.createConversation(baseNotebook(base.settings.quaderni).id)
      conversation = snapshot.conversations.find((item) => item.id === snapshot.activeId) ?? null
      if (conversation) setState(snapshot)
    }
    if (!conversation) return
    const mode = conversation?.mode ?? idleMode
    const webSearch = conversation?.webSearch ?? idleSearch
    const model = conversation?.model || base.settings.defaultModel
    const userId = newId()
    const assistantId = newId()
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
                    ...withAttachments(docs)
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

  /** Takes back the last turn and puts the message in the box again, to change it. */
  async function editLast() {
    if (!active || streaming) return
    const result = await window.lume.rewindLastTurn(active.id)
    mergeSnapshot(result.state, active.id)
    setDraft(result.text || '')
    setFoto(result.image)
    setDocumenti(attachmentsOf(result))
  }

  /** Takes back the last turn and sends the same message, keeping up to two earlier answers. */
  async function retryLast() {
    if (!active || streaming) return
    const ultima = [...active.messages].reverse().find((message) => message.role === 'assistant')
    const tenute = [
      ...(ultima?.versioni || []),
      ultima && (ultima.content || ultima.error)
        ? { content: ultima.content, thinking: ultima.thinking, traces: ultima.traces, ragionato: ultima.ragionato, error: ultima.error }
        : null
    ].filter((item): item is ReplyVersion => Boolean(item && (item.content || item.error))).slice(-2)
    const result = await window.lume.rewindLastTurn(active.id)
    // The answer is redone in this chat, even if another device is looking at a different one meanwhile.
    const base = stayOn(result.state, active.id)
    const docs = attachmentsOf(result)
    if (!result.text && !result.image && !docs.length) {
      setState(base)
      return
    }
    await send(result.text || '', base, result.image, docs, tenute)
  }

  return { send, editLast, retryLast }
}

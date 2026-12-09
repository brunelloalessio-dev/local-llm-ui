import { useRef, type Dispatch, type RefObject, type SetStateAction } from 'react'
import { withAttachments, attachmentsOf, withPhotos, photosOf } from '../../../shared/attachments'
import { linguaDa, TESTI } from '../../../shared/lingue/index'
import { baseNotebook } from '../../../shared/notebooks'
import { stayOn } from '../../../shared/keepActiveChat'
import type { Conversation, Attachment, Mode, PersistedState, ReplyVersion } from '../../../shared/types'
import { attachFromComputer } from '../computerAttachments'
import { newId } from '../newId'
import type { SentMessage } from './conversationState'
import { MAX_PHOTOS } from '../../../shared/limits'

/** The answer being written, if any. */
type Streaming = { conversationId: string; messageId: string } | null

/**
 * Sending a message, and taking the last turn back to edit or retry it.
 *
 * @param state Chats and settings on screen, null while loading.
 * @param setState Sets them.
 * @param active The open chat, null before the first message of a new one.
 * @param draft Text in the message box, with `setDraft`.
 * @param photo Attached photo, with `setPhoto`.
 * @param documents Attached documents, with `setDocuments`.
 * @param idleMode Mode chosen before the chat exists.
 * @param idleSearch Web search chosen before the chat exists.
 * @param streaming Answer in progress, with `setStreaming` and `streamingRef`.
 * @param setActivity Sets the line that says what the model is doing.
 * @param setNotice Sets the notice about the answer.
 * @param setWaiting Says that a message is waiting for the computer.
 * @param setHint Sets the hint or error shown to the user.
 * @param waitingRef The message waiting to be sent again.
 * @param lastSent The message just sent, until its answer ends.
 * @param mergeSnapshot Takes a new state from the computer.
 * @returns `send`, `editLast` and `retryLast`.
 */
export function useSend({
  state,
  setState,
  active,
  draft,
  setDraft,
  photo,
  setPhoto,
  documents,
  setDocuments,
  idleMode,
  idleSearch,
  streaming,
  setStreaming,
  streamingRef,
  setActivity,
  setNotice,
  setWaiting,
  setHint,
  waitingRef,
  lastSent,
  mergeSnapshot
}: {
  state: PersistedState | null
  setState: Dispatch<SetStateAction<PersistedState | null>>
  active: Conversation | null
  draft: string
  setDraft: (value: string) => void
  photo: string[]
  setPhoto: (value: string[]) => void
  documents: Attachment[]
  setDocuments: (value: Attachment[]) => void
  idleMode: Mode
  idleSearch: boolean
  streaming: Streaming
  setStreaming: (value: Streaming) => void
  streamingRef: RefObject<Streaming>
  setActivity: (value: string) => void
  setNotice: (value: string) => void
  setWaiting: (value: boolean) => void
  setHint: (value: string) => void
  waitingRef: RefObject<SentMessage | null>
  lastSent: RefObject<SentMessage | null>
  mergeSnapshot: (snapshot: PersistedState, apri?: string | null) => void
}) {
  // True while the files named in a message are being read, so a second Enter does not send twice.
  const readingRef = useRef(false)

  /**
   * Sends a message: shows it at once with an empty answer under it, then asks the computer.
   * Does nothing while another answer is being written.
   *
   * @param text Text to send; when omitted, what is in the message box.
   * @param source State to start from, when the one on screen is out of date.
   * @param images Photos to send; omitted means the attached ones.
   * @param attachedDocs Documents to send; omitted means the attached ones, null means none.
   * @param versions Earlier answers to keep, when retrying.
   * @example void send('Hello', undefined, [], null) // text only
   */
  async function send(
    text?: string,
    source?: PersistedState,
    images?: string[],
    attachedDocs?: Attachment[] | null,
    versions?: ReplyVersion[]
  ) {
    let attached = images === undefined ? photo : images
    let docs = attachedDocs === undefined ? documents : attachedDocs || []
    const content = (text ?? draft).trim()
    const base = source ?? state
    if ((!content && !attached.length && !docs.length) || streaming || !base) return
    // ! Only for what is typed in the box: a suggestion from the model must never open files.
    if (text === undefined && content && window.lume.guardaPercorsi) {
      if (readingRef.current) return
      readingRef.current = true
      try {
        const already = { documenti: docs.map((doc) => doc.nome), foto: attached.length >= MAX_PHOTOS }
        const modelName =
          base.conversations.find((item) => item.id === base.activeId)?.model || base.settings.defaultModel
        const inspected = await window.lume.guardaPercorsi(content, already, modelName)
        if (inspected.esito === 'annulla') return
        if (inspected.esito === 'errore') return setHint(inspected.errore)
        if (inspected.esito === 'letti') {
          const merged = await attachFromComputer(
            inspected.elementi,
            attached,
            docs,
            TESTI[linguaDa(base.settings.lingua, navigator.language)].allegati
          )
          attached = merged.foto
          docs = merged.documenti
        }
      } catch (error) {
        return setHint(error instanceof Error ? error.message : 'Non riesco a leggere quel file.')
      } finally {
        readingRef.current = false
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
    setPhoto([])
    setDocuments([])
    setHint('')
    setWaiting(false)
    waitingRef.current = null
    lastSent.current = { conversationId, text: content, images: attached, documenti: docs }
    setNotice('')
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
                title:
                  item.title === 'Nuova chat'
                    ? (
                        content ||
                        docs[0]?.nome ||
                        TESTI[linguaDa(origin.settings.lingua, navigator.language)].computer.photoTitle
                      )
                        .replace(/\s+/g, ' ')
                        .trim()
                        .slice(0, 48)
                    : item.title,
                messages: [
                  ...item.messages,
                  {
                    id: userId,
                    role: 'user' as const,
                    content,
                    ...withPhotos(attached),
                    ...withAttachments(docs)
                  },
                  {
                    id: assistantId,
                    role: 'assistant' as const,
                    content: '',
                    traces: [],
                    modello: model,
                    versioni: versions?.length ? versions : undefined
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
      // `image` too: a computer not yet updated reads only that one.
      image: attached[0],
      images: attached.length ? attached : undefined,
      documenti: docs.length ? docs : undefined,
      versioni: versions?.length ? versions : undefined,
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
    setPhoto(photosOf(result))
    setDocuments(attachmentsOf(result))
  }

  /**
   * Takes back the last turn and sends the same message, keeping up to two earlier answers.
   *
   * @param model Model to redo it with; omitted means the chat's own.
   */
  async function retryLast(model?: string) {
    if (!active || streaming) return
    const lastReply = [...active.messages].reverse().find((message) => message.role === 'assistant')
    const kept = [
      ...(lastReply?.versioni || []),
      lastReply && (lastReply.content || lastReply.error)
        ? {
            content: lastReply.content,
            thinking: lastReply.thinking,
            traces: lastReply.traces,
            ragionato: lastReply.ragionato,
            error: lastReply.error,
            modello: lastReply.modello
          }
        : null
    ]
      .filter((item): item is ReplyVersion => Boolean(item && (item.content || item.error)))
      .slice(-2)
    // A model picked for the retry becomes the chat's one, so the next answers use it too.
    if (model && model !== active.model) await window.lume.patchConversation(active.id, { model })
    const result = await window.lume.rewindLastTurn(active.id)
    // The answer is redone in this chat, even if another device is looking at a different one meanwhile.
    const base = stayOn(result.state, active.id)
    const docs = attachmentsOf(result)
    if (!result.text && !photosOf(result).length && !docs.length) {
      setState(base)
      return
    }
    await send(result.text || '', base, photosOf(result), docs, kept)
  }

  return { send, editLast, retryLast }
}

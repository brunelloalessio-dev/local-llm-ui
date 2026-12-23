import { useRef, type Dispatch, type RefObject, type SetStateAction } from 'react'
import { primeChimeIfOn } from '../chime'
import { attachmentsOf, photosOf } from '../../../shared/attachments'
import { baseNotebook } from '../../../shared/notebooks'
import { stayOn } from '../../../shared/keepActiveChat'
import type { Conversation, Attachment, PersistedState, ReplyVersion, Rewrite } from '../../../shared/types'
import { newId } from '../newId'
import { writingToSend } from '../components/writing/writingStore'
import type { SentMessage } from './conversationState'
import { absorbNamedFiles, keptReplies, withOutgoing } from './outgoing'
import type { ChosenProcedure, Composer } from './useComposer'
import type { ReplyState } from './useReplyEvents'

/** What `deliver` needs from the screen. The hook keeps the ref; the rest is already in its arguments. */
type SendEnv = {
  state: PersistedState | null
  setState: Dispatch<SetStateAction<PersistedState | null>>
  composer: Composer
  reply: ReplyState
  reading: { current: boolean }
  waitingRef: RefObject<SentMessage | null>
  lastSent: RefObject<SentMessage | null>
}

/**
 * Sends a message: shows it at once with an empty answer under it, then asks the computer.
 * Does nothing while another answer is being written.
 *
 * @param env The screen: chats, the message box and the answer in progress.
 * @param text Text to send; when omitted, what is in the message box.
 * @param source State to start from, when the one on screen is out of date.
 * @param images Photos to send; omitted means the attached ones.
 * @param attachedDocs Documents to send; omitted means the attached ones, null means none.
 * @param versions Earlier answers to keep, when retrying.
 * @param rewrite Asks for the answer to be redone shorter, simpler or translated.
 * @param chosen The procedure to follow when `text` is given; with no text, the one chosen in the box is used.
 * @returns Resolves when the message is handed to the computer, or right away if nothing was sent.
 * @example void deliver(env, 'Hello', undefined, [], null) // text only
 */
async function deliver(
  env: SendEnv,
  text?: string,
  source?: PersistedState,
  images?: string[],
  attachedDocs?: Attachment[] | null,
  versions?: ReplyVersion[],
  rewrite?: Rewrite,
  chosen?: ChosenProcedure
) {
  const { state, setState, composer, reply, reading, waitingRef, lastSent } = env
  const { streaming, setStreaming, streamingRef, setActivity, setNotice } = reply
  const { draft, photo, documents, idleMode, idleSearch, setHint, setWaiting } = composer
  let attached = images === undefined ? photo : images
  let docs = attachedDocs === undefined ? documents : attachedDocs || []
  const content = (text ?? draft).trim()
  // ! Only the box and a redo carry a procedure: a suggestion from the model never does.
  const procedure = text === undefined ? (composer.procedure ?? undefined) : chosen
  const base = source ?? state
  if ((!content && !attached.length && !docs.length) || streaming || !base) return
  // Still inside the click or the key press: later a phone would refuse to make a sound.
  primeChimeIfOn()
  // ! Only for what is typed in the box: a suggestion from the model must never open files.
  if (text === undefined && content) {
    const taken = await absorbNamedFiles(reading, content, attached, docs, base, setHint)
    if (!taken) return
    attached = taken.attached
    docs = taken.docs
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
  composer.clear()
  // A suggestion from the model is not the message the procedure was chosen for: it stays chosen.
  if (text !== undefined && composer.procedure) composer.setProcedure(composer.procedure)
  setHint('')
  setWaiting(false)
  waitingRef.current = null
  lastSent.current = { conversationId, text: content, images: attached, documenti: docs, procedure }
  setNotice('')
  streamingRef.current = { conversationId, messageId: assistantId }
  setStreaming({ conversationId, messageId: assistantId })
  setActivity('Attendo il modello…')
  setState((current) =>
    withOutgoing(current, {
      source,
      conversation,
      conversationId,
      mode,
      model,
      webSearch,
      content,
      docs,
      userId,
      assistantId,
      attached,
      versions,
      procedure
    })
  )
  const writingId = await writingToSend()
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
    rewrite,
    procedureId: procedure?.id,
    writingId,
    mode,
    model,
    webSearch
  })
}

/**
 * Sending a message, and taking the last turn back to edit or retry it.
 *
 * @param state Chats and settings on screen, null while loading.
 * @param setState Sets them.
 * @param active The open chat, null before the first message of a new one.
 * @param composer The message box and what goes with it.
 * @param reply The answer in progress and how to change what is shown about it (`useReplyEvents`).
 * @param waitingRef The message waiting to be sent again.
 * @param lastSent The message just sent, until its answer ends.
 * @returns `send`, `editLast` and `retryLast`.
 */
export function useSend({
  state,
  setState,
  active,
  composer,
  reply,
  waitingRef,
  lastSent
}: {
  state: PersistedState | null
  setState: Dispatch<SetStateAction<PersistedState | null>>
  active: Conversation | null
  composer: Composer
  reply: ReplyState
  waitingRef: RefObject<SentMessage | null>
  lastSent: RefObject<SentMessage | null>
}) {
  const { streaming, mergeSnapshot } = reply
  // True while the files named in a message are being read, so a second Enter does not send twice.
  const readingRef = useRef(false)

  /**
   * Sends what is in the box, or the text given to it.
   *
   * @param text Text to send; when omitted, what is in the message box.
   * @param source State to start from, when the one on screen is out of date.
   * @param images Photos to send; omitted means the attached ones.
   * @param attachedDocs Documents to send; omitted means the attached ones, null means none.
   * @param versions Earlier answers to keep, when retrying.
   * @param rewrite Asks for the answer to be redone shorter, simpler or translated.
   * @param chosen The procedure to follow, for a redo or a message sent again.
   * @returns The same promise as `deliver`.
   */
  function send(
    text?: string,
    source?: PersistedState,
    images?: string[],
    attachedDocs?: Attachment[] | null,
    versions?: ReplyVersion[],
    rewrite?: Rewrite,
    chosen?: ChosenProcedure
  ) {
    return deliver(
      { state, setState, composer, reply, reading: readingRef, waitingRef, lastSent },
      text,
      source,
      images,
      attachedDocs,
      versions,
      rewrite,
      chosen
    )
  }

  /** Takes back the last turn and puts the message in the box again, to change it. */
  async function editLast() {
    if (!active || streaming) return
    const result = await window.lume.rewindLastTurn(active.id)
    mergeSnapshot(result.state, active.id)
    composer.fill(result.text || '', photosOf(result), attachmentsOf(result), result.procedure ?? null)
  }

  /**
   * Takes back the last turn and sends the same message, keeping up to two earlier answers.
   *
   * @param model Model to redo it with; omitted means the chat's own.
   * @param rewrite Redoes it shorter, simpler or translated instead of from scratch.
   */
  async function retryLast(model?: string, rewrite?: Pick<Rewrite, 'kind' | 'language'>) {
    if (!active || streaming) return
    // ! The answer to rewrite is read before the turn is taken back: after that it is gone.
    const previous = [...active.messages].reverse().find((message) => message.role === 'assistant')?.content ?? ''
    if (rewrite && !previous.trim()) return
    const kept = keptReplies(active.messages)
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
    await send(
      result.text || '',
      base,
      photosOf(result),
      docs,
      kept,
      rewrite && { ...rewrite, previous },
      result.procedure
    )
  }

  return { send, editLast, retryLast }
}

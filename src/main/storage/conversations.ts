import { noteCards } from './cardsTakenBack'
import { applyMemoryChange } from '../../shared/memoryChange'
import { changeRepoNotes } from '../coding/repos'
import { compareChats } from '../../shared/retention'
import { purgedTrash } from '../../shared/trash'
import { noteTakenBack } from './recordings'
import { attachmentsOf, photosOf } from '../../shared/attachments'
import { isSummary } from '../../shared/summary'
import { canJoin, closeCards, mergedChat } from '../../shared/mergeChats'
import { baseNotebook, projectModel } from '../../shared/notebooks'
import type { ChatTag } from '../../shared/chatTag'
import type { Conversation } from '../../shared/types'
import { versionOf } from './replyVersion'
import type { FeedbackReason } from '../../shared/feedback'
import { data } from './state'
import { persist } from './disk'
import { updateSettings, syncNotebooks } from './preferences'

/**
 * The chats in display order.
 *
 * @returns a sorted copy of the list
 */
export function sortedConversations(): Conversation[] {
  return [...data.conversations].sort(compareChats)
}

/**
 * Finds a chat.
 *
 * @param id - its id
 * @returns the stored object (not a copy), or null
 */
export function getConversation(id: string): Conversation | null {
  return data.conversations.find((c) => c.id === id) ?? null
}

/**
 * Creates an empty chat and saves it.
 *
 * @param options.attiva - whether it becomes the open chat
 * @param options.quadernoId - the project it belongs to
 * @returns the new chat
 * @example createConversation({ attiva: false })
 */
export function createConversation({
  attiva: makeActive = true,
  quadernoId = '',
  temporary = false
} = {}): Conversation {
  const now = Date.now()
  // Without a choice the saved one applies: older pages on the phone rely on this.
  const project = data.settings.quaderni.some((notebook) => notebook.id === quadernoId)
    ? quadernoId
    : data.settings.quadernoId
  const conversation: Conversation = {
    id: crypto.randomUUID(),
    title: 'Nuova chat',
    mode: 'chat',
    // ! Only the model changes, never num_ctx: the project's model is loaded with the same context.
    model: projectModel(data.settings, project),
    webSearch: true,
    quadernoId: project,
    createdAt: now,
    updatedAt: now,
    messages: [],
    transcript: [],
    ...(temporary ? { temporary: true } : {})
  }
  data.conversations.unshift(conversation)
  if (makeActive) {
    dropTemporary(conversation.id)
    data.activeId = conversation.id
  }
  persist()
  return conversation
}

/**
 * Renames a chat, trimming the title to 80 characters.
 *
 * @param id - which chat
 * @param title - the new title; empty restores the default one
 * @returns the chat, or null if not found
 */
export function renameConversation(id: string, title: string): Conversation | null {
  const conversation = getConversation(id)
  if (!conversation) return null
  const cleaned = title.replace(/\s+/g, ' ').trim().slice(0, 80)
  conversation.title = cleaned || 'Nuova chat'
  conversation.updatedAt = Date.now()
  persist()
  return conversation
}

/**
 * Pins or unpins a chat. A third pin is silently ignored.
 *
 * @param id - which chat
 * @param pinned - true to pin
 */
export function pinConversation(id: string, pinned: boolean): void {
  const conversation = getConversation(id)
  if (!conversation) return
  if (pinned) {
    const others = data.conversations.filter((item) => item.fissata && item.id !== id)
    if (others.length >= 2) return
    conversation.fissata = true
  } else {
    conversation.fissata = false
    delete conversation.pinOrder
  }
  data.conversations.sort(compareChats)
  persist()
}

/**
 * Sets or clears the colour of a chat. The chat keeps its place in the list: a colour is not a change of the chat.
 *
 * @param id - which chat
 * @param tag - the colour, or undefined to clear it
 */
export function tagConversation(id: string, tag: ChatTag | undefined): void {
  const conversation = getConversation(id)
  if (!conversation) return
  conversation.tag = tag
  persist()
}

/** Chats deleted since Fioca was opened: they serve «Annulla», even the empty ones, and keep work still running from bringing a chat back. */
const deleted = new Map<string, Conversation>()

/** Chats erased for good since Fioca was opened. Unlike `deleted` they cannot be restored: a reply that ends later must not write them back. */
const erased = new Set<string>()

/** Temporary chats already let go: work that ends later must not bring them back. */
const droppedTemporary = new Set<string>()

/**
 * Lets go of the temporary chats other than the one now in front: they live only while open.
 * ! They are not put in the bin and not in `deleted`: nothing of them is kept.
 *
 * @param keepId - the chat that is being opened, which stays
 * @param withSide - keep the side chats asked beside it too: a screen may be showing them
 */
export function dropTemporary(keepId: string | null, withSide = false): void {
  /** Whether a chat goes. */
  const goes = (chat: Conversation) =>
    chat.temporary && chat.id !== keepId && !(withSide && chat.continuedFrom?.id === keepId)
  for (const chat of data.conversations) if (goes(chat)) droppedTemporary.add(chat.id)
  data.conversations = data.conversations.filter((chat) => !goes(chat))
}

/**
 * Deletes a chat, keeping it aside so it can be restored.
 *
 * @param id - which chat
 * @returns the id of the chat now open, or null
 */
export function deleteConversation(id: string): string | null {
  const removed = getConversation(id)
  // Kept aside for a week: an empty chat is not worth a place in the bin.
  if (removed?.temporary) droppedTemporary.add(id)
  else if (removed) deleted.set(id, removed)
  if (removed?.messages.length && !removed.temporary) {
    data.trash = purgedTrash([...(data.trash ?? []), { at: Date.now(), chat: removed }], Date.now())
  }
  data.conversations = data.conversations.filter((c) => c.id !== id)
  if (data.activeId === id) {
    data.activeId = sortedConversations()[0]?.id ?? null
  }
  persist()
  return data.activeId
}

/**
 * Brings back a chat deleted since Fioca was opened. Does nothing otherwise.
 *
 * @param id - which chat
 */
export function restoreConversation(id: string): void {
  const chat = data.trash?.find((entry) => entry.chat.id === id)?.chat ?? deleted.get(id)
  if (!chat || getConversation(id)) return
  deleted.delete(id)
  data.trash = data.trash?.filter((entry) => entry.chat.id !== id)
  // Meanwhile its project may be gone, or the two pinned chats may be others.
  if (!data.settings.quaderni.some((notebook) => notebook.id === chat.quadernoId)) {
    chat.quadernoId = baseNotebook(data.settings.quaderni).id
  }
  if (data.conversations.filter((item) => item.fissata).length >= 2) {
    chat.fissata = false
    delete chat.pinOrder
  }
  // Brought back today: the cleaning of old chats must not take it at the next start.
  chat.updatedAt = Date.now()
  data.conversations.push(chat)
  data.conversations.sort(compareChats)
  persist()
}

/**
 * Removes the last exchange, from the screen and from the model's context, so that it can
 * be sent again or edited.
 *
 * @param id - which chat
 * @returns what the user had written and attached, or null if there is nothing to remove
 */
export function rewindLastTurn(id: string): {
  text: string
  image: string | null
  images: string[]
  documento: Conversation['messages'][number]['documento'] | null
  documenti: NonNullable<Conversation['messages'][number]['documenti']>
  procedure?: { id: string; nome: string }
} | null {
  const conversation = getConversation(id)
  if (!conversation) return null
  let userIndex = -1
  for (let i = conversation.messages.length - 1; i >= 0; i -= 1) {
    if (conversation.messages[i].role === 'user') {
      userIndex = i
      break
    }
  }
  if (userIndex < 0) return null
  const text = conversation.messages[userIndex].content
  const images = photosOf(conversation.messages[userIndex])
  const attachments = attachmentsOf(conversation.messages[userIndex])
  const firstAttachment = attachments[0] ?? null
  const procedure = conversation.messages[userIndex].procedure
  noteTakenBack(id, attachments)
  noteCards(id, text, conversation.messages.slice(userIndex + 1), images[0])
  conversation.messages = conversation.messages.slice(0, userIndex)
  // Find the last turn the user typed, skipping hidden nudges.
  // ! After a compaction it may be gone: then the context stays as it is, otherwise it would be emptied.
  for (let i = conversation.transcript.length - 1; i >= 0; i -= 1) {
    const message = conversation.transcript[i]
    if (message.role !== 'user' || message.hidden || isSummary(message, i)) continue
    conversation.transcript = conversation.transcript.slice(0, i)
    break
  }
  if (conversation.messages.length === 0) {
    conversation.title = 'Nuova chat'
    conversation.transcript = []
  }
  conversation.contestoCompatto = conversation.transcript.some(isSummary)
  delete conversation.contestoToken
  saveConversation(conversation)
  return {
    text,
    image: images[0] ?? null,
    images,
    documento: firstAttachment,
    documenti: attachments,
    ...(procedure ? { procedure } : {})
  }
}

/**
 * Copies a chat up to and including one answer into a new chat, which becomes the open one.
 * The original is not touched.
 *
 * @param id - the chat to branch from
 * @param messageId - the answer where the new chat ends; the rest is left out
 * @returns the new chat, or null if the answer is not there or its context can no longer be cut
 */
export function forkConversation(id: string, messageId: string): Conversation | null {
  const source = getConversation(id)
  const index = source?.messages.findIndex((message) => message.id === messageId && message.role === 'assistant')
  if (!source || index === undefined || index < 0) return null
  const dropped = source.messages.slice(index + 1).filter((message) => message.role === 'user').length
  // ! A summary may already contain the turns after the chosen answer: only the last answer is safe then.
  if (dropped > 0 && source.transcript.some(isSummary)) return null
  let cut = source.transcript.length
  let seen = 0
  // The model's context is cut before the first user turn that comes after the chosen answer.
  // ! After a compaction those turns may be gone: then there is no safe place to cut.
  for (let i = source.transcript.length - 1; i >= 0 && seen < dropped; i -= 1) {
    const turn = source.transcript[i]
    if (turn.role !== 'user' || turn.hidden || isSummary(turn, i)) continue
    seen += 1
    cut = i
  }
  if (seen < dropped) return null
  const now = Date.now()
  const copy: Conversation = {
    ...structuredClone({ ...source, messages: [], transcript: [] }),
    id: crypto.randomUUID(),
    title: source.title,
    fissata: undefined,
    pinOrder: undefined,
    createdAt: now,
    updatedAt: now,
    messages: structuredClone(source.messages.slice(0, index + 1)),
    transcript: structuredClone(source.transcript.slice(0, cut))
  }
  // ! A copy of a coding chat keeps its repository but starts again from «always ask».
  if (copy.repoId) copy.codingLevel = 'ask'
  delete copy.codingAllowed
  delete copy.codingLog
  // The last answer of the copy keeps no follow-ups and no open note proposal from the old chat.
  const last = copy.messages[copy.messages.length - 1]
  delete last.seguiti
  if (last.memoria?.stato === 'proposta') last.memoria = { ...last.memoria, stato: 'scartata' }
  // Same for an automation proposal: the card must not be confirmable twice, once per chat.
  if (last.automazione?.stato === 'proposta') last.automazione = { ...last.automazione, stato: 'scartata' }
  closeCards(copy.messages)
  delete copy.contestoToken
  copy.contestoCompatto = copy.transcript.some(isSummary)
  data.conversations.unshift(copy)
  data.activeId = copy.id
  persist()
  return copy
}

/**
 * Adds a chat at the end of another and puts the added one in the bin, from where it can be restored.
 *
 * @param targetId - the chat that stays
 * @param sourceId - the chat to add
 * @returns true if it was done
 */
export function mergeConversations(targetId: string, sourceId: string): boolean {
  const target = getConversation(targetId)
  const source = getConversation(sourceId)
  if (!target || !source || !canJoin(target, source)) return false
  data.conversations = data.conversations.map((chat) =>
    chat.id === targetId ? mergedChat(target, source, Date.now()) : chat
  )
  deleteConversation(sourceId)
  data.activeId = targetId
  persist()
  return true
}

/**
 * Answers a proposed memory: keeps its new lines in the project note, or discards them.
 *
 * @param conversationId - the chat
 * @param messageId - the answer carrying the proposal
 * @param keep - true to keep
 */
export function decideMemory(conversationId: string, messageId: string, keep: boolean): void {
  const conversation = getConversation(conversationId)
  const message = conversation?.messages.find((item) => item.id === messageId)
  if (!conversation || !message?.memoria || message.memoria.stato !== 'proposta') return
  if (keep && conversation.repoId) {
    // * In a coding chat the card writes into the notes of the repository, not into the project.
    const { righe, change = [], remove = [] } = message.memoria
    changeRepoNotes(conversation.repoId, (notes) => applyMemoryChange(notes, { add: righe, change, remove }))
  } else if (keep) {
    syncNotebooks()
    const id = conversation.quadernoId || data.settings.quadernoId
    const notebooks = data.settings.quaderni.map((notebook) => {
      if (notebook.id !== id) return notebook
      const { righe, change = [], remove = [] } = message.memoria!
      return { ...notebook, nota: applyMemoryChange(notebook.nota, { add: righe, change, remove }) }
    })
    updateSettings({ quaderni: notebooks })
  }
  message.memoria = { ...message.memoria, stato: keep ? 'tenuta' : 'scartata' }
  saveConversation(conversation)
}

/**
 * Marks an answer as good or to improve. Only an answer of the assistant can be marked.
 *
 * @param conversationId - the chat
 * @param messageId - the answer
 * @param vote - `none` takes the mark away
 * @param reason - why a `bad` answer was not good; ignored with the other votes
 */
export function rateReply(
  conversationId: string,
  messageId: string,
  vote: 'good' | 'bad' | 'none',
  reason?: FeedbackReason
): void {
  const conversation = getConversation(conversationId)
  const message = conversation?.messages.find((item) => item.id === messageId)
  if (!conversation || message?.role !== 'assistant') return
  if (vote === 'none') delete message.feedback
  else message.feedback = vote
  if (vote === 'bad' && reason) message.feedbackReason = reason
  else delete message.feedbackReason
  saveConversation(conversation)
}

/**
 * Makes an earlier version of a redone answer the one in the chat. The answer it replaces
 * goes in its place, so nothing is lost and the person can go back.
 *
 * @param conversationId - the chat
 * @param messageId - the answer
 * @param index - which earlier version, as in `versioni`
 */
export function keepVersion(conversationId: string, messageId: string, index: number): void {
  const conversation = getConversation(conversationId)
  const message = conversation?.messages.find((item) => item.id === messageId)
  const picked = message?.versioni?.[index]
  if (!conversation || !message?.versioni || message.role !== 'assistant' || !picked) return
  // ! The model reads the transcript, not the screen: without the old answer there (after a
  // ! compaction, say) the swap would leave the model remembering the one that was dropped.
  const remembered = [...conversation.transcript]
    .reverse()
    .find((turn) => turn.role === 'assistant' && turn.content === message.content)
  if (!remembered || !picked.content.trim() || !message.content.trim()) return
  remembered.content = picked.content
  const current = versionOf(message)
  message.versioni = message.versioni.map((version, at) => (at === index ? current : version))
  Object.assign(message, {
    content: picked.content,
    thinking: picked.thinking,
    traces: picked.traces,
    plan: picked.plan,
    ragionato: picked.ragionato,
    speed: undefined,
    error: picked.error,
    modello: picked.modello,
    translatedTo: picked.translatedTo,
    unwritten: picked.unwritten,
    unchecked: picked.unchecked,
    // What followed the old answer does not belong to the other one.
    seguiti: undefined,
    memoria: undefined
  })
  saveConversation(conversation)
}

/**
 * Puts a bookmark on a message, or takes it away. Any message can have one.
 *
 * @param conversationId - the chat
 * @param messageId - the message
 * @param starred - false takes the bookmark away
 */
export function bookmarkMessage(conversationId: string, messageId: string, starred: boolean): void {
  const conversation = getConversation(conversationId)
  const message = conversation?.messages.find((item) => item.id === messageId)
  if (!conversation || !message) return
  if (starred) message.starred = true
  else delete message.starred
  saveConversation(conversation)
}

/**
 * Sets the open chat.
 *
 * @param id - the chat, or null for none
 * @param withSide - keep the side chats asked beside it (see `dropTemporary`)
 */
export function setActive(id: string | null, withSide = false): void {
  dropTemporary(id, withSide)
  data.activeId = id
  persist()
}

/**
 * Stores a chat, adding it if new, and updates its date.
 *
 * @param conversation - the chat to store
 */
export function saveConversation(conversation: Conversation): void {
  const index = data.conversations.findIndex((c) => c.id === conversation.id)
  conversation.updatedAt = Date.now()
  // Work finishing after «Elimina» must not make the chat reappear.
  if (
    index === -1 &&
    (deleted.has(conversation.id) || droppedTemporary.has(conversation.id) || erased.has(conversation.id))
  )
    return
  if (index === -1) data.conversations.unshift(conversation)
  else data.conversations[index] = conversation
  persist()
}

/**
 * Removes one chat from the bin for good.
 *
 * @param id - which chat
 */
export function eraseFromTrash(id: string): void {
  deleted.delete(id)
  data.trash = data.trash?.filter((entry) => entry.chat.id !== id)
  persist()
}

/**
 * Removes a chat from everywhere in memory and on disk: the list, the bin and what is kept aside
 * for «Annulla». Unlike `deleteConversation`, nothing is left to restore.
 *
 * @param id - which chat
 */
export function eraseConversation(id: string): void {
  deleted.delete(id)
  droppedTemporary.delete(id)
  // ! Remembered: a reply still running when «Cancella tutto» came would otherwise save the chat again.
  erased.add(id)
  data.trash = data.trash?.filter((entry) => entry.chat.id !== id)
  data.conversations = data.conversations.filter((chat) => chat.id !== id)
  if (data.activeId === id) data.activeId = sortedConversations()[0]?.id ?? null
  persist()
}

/** Empties the bin for good. */
export function emptyTrash(): void {
  deleted.clear()
  data.trash = []
  persist()
}

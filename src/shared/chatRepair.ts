import type { Conversation, Mode } from './types'
import { MODES } from './types'
import { isObject, isText } from './validate'

/** Whether a stored list entry looks like a message: an object that says who wrote it. */
const hasRole = (entry: unknown): boolean => isObject(entry) && isText(entry.role)

/** The messages of a stored list: entries without a role are dropped, and a missing text becomes empty. */
const messagesOf = (list: unknown[]) =>
  list
    .filter(hasRole)
    .map((entry) => ({
      ...(entry as object),
      content: isText((entry as { content?: unknown }).content) ? (entry as { content: string }).content : ''
    }))

/**
 * Makes the chats read from disk safe to use. A chat that lost a field (an old version, a hand
 * edit, a half-written copy) is repaired instead of stopping the load, which left the window black.
 * Entries that are not chats at all are dropped; the chats around them are kept.
 *
 * @param list - the `conversations` value of a parsed data file, of any shape
 * @returns the chats, each with the lists and simple fields the program relies on
 * @example repairChats([{ id: 'a' }]) // [{ id: 'a', title: '', mode: 'chat', …, messages: [], transcript: [] }]
 */
export function repairChats(list: unknown): Conversation[] {
  if (!Array.isArray(list)) return []
  const chats: Conversation[] = []
  for (const entry of list) {
    if (!isObject(entry) || !isText(entry.id) || !entry.id) continue
    const now = Date.now()
    const created = Number.isFinite(entry.createdAt) ? (entry.createdAt as number) : now
    chats.push({
      ...(entry as Partial<Conversation>),
      id: entry.id,
      title: isText(entry.title) ? entry.title : '',
      mode: MODES.some((known) => known.id === entry.mode) ? (entry.mode as Mode) : 'chat',
      model: isText(entry.model) ? entry.model : '',
      webSearch: entry.webSearch === true,
      createdAt: created,
      updatedAt: Number.isFinite(entry.updatedAt) ? (entry.updatedAt as number) : created,
      messages: Array.isArray(entry.messages) ? (messagesOf(entry.messages) as Conversation['messages']) : [],
      transcript: Array.isArray(entry.transcript) ? (messagesOf(entry.transcript) as Conversation['transcript']) : []
    })
  }
  return chats
}

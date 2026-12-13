// The text left in the message box of each chat, kept on this device (localStorage) so it is still
// there after switching chat or closing Fioca. Only the text: photos and documents are not kept.
import { DRAFTS_MAX, DRAFT_CHARS_MAX } from '../../shared/limits'

/** Where the drafts are kept. */
const KEY = 'lume-bozze'

/** Whoever shows which chats have a draft. */
const listeners = new Set<() => void>()

/**
 * The drafts saved on this device.
 *
 * @returns chat id → text
 */
function readAll(): Record<string, string> {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(KEY) || '{}')
    if (!saved || typeof saved !== 'object') return {}
    return Object.fromEntries(
      Object.entries(saved).filter((entry): entry is [string, string] => typeof entry[1] === 'string')
    )
  } catch {
    return {}
  }
}

/**
 * The draft of a chat.
 *
 * @param chatId - the chat
 * @returns its text, empty when there is none
 */
export const draftOf = (chatId: string): string => readAll()[chatId] ?? ''

/**
 * Keeps the draft of a chat; an empty one is forgotten. Only the newest `DRAFTS_MAX` are kept.
 *
 * @param chatId - the chat
 * @param text - what is in the message box
 */
export function keepDraft(chatId: string, text: string): void {
  if (!chatId) return
  const all = readAll()
  const had = Boolean(all[chatId])
  delete all[chatId]
  if (text.trim()) all[chatId] = text.slice(0, DRAFT_CHARS_MAX)
  // Insertion order is age: the oldest go first.
  const kept = Object.entries(all).slice(-DRAFTS_MAX)
  try {
    localStorage.setItem(KEY, JSON.stringify(Object.fromEntries(kept)))
  } catch {
    // A full storage only loses the draft.
  }
  if (had !== Boolean(text.trim())) for (const listener of listeners) listener()
}

/**
 * Calls back when a chat gains or loses its draft.
 *
 * @param listener - what to call
 * @returns stops listening
 */
export function onDraftsChange(listener: () => void): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

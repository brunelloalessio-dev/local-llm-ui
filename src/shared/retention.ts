import type { Conversation, OllamaMessage } from './types'
import { TESTI, type Testi } from './lingue/index'

/** The words of the expiry warnings in one language. */
type ExpiryTexts = Testi['expiry']

/** Page texts up to this many characters are left as they are. */
const PAGE_TEXT_MAX = 280
const DAY = 86_400_000
/** How many days ahead to warn that a chat is about to be deleted. */
const NOTICE_DAYS = 3
/** How many chats can be pinned to the top. */
const MAX_PINNED = 2

/**
 * Shortens the text of web pages already read, to free context.
 * The search and the sources shown in the chat stay.
 *
 * @param transcript What goes to the model. ! Changed in place.
 * @returns True if something was shortened, so the chat must be saved.
 */
export function compactPages(transcript: OllamaMessage[]): boolean {
  let changed = false
  for (const message of transcript) {
    if (message.role !== 'tool' || !message.content) continue
    let payload: { content?: unknown; title?: unknown; url?: unknown; truncated?: boolean }
    try {
      payload = JSON.parse(message.content) as typeof payload
    } catch {
      continue
    }
    if (typeof payload.content !== 'string' || payload.content.length <= PAGE_TEXT_MAX) continue
    const name =
      typeof payload.title === 'string' && payload.title
        ? payload.title
        : typeof payload.url === 'string' && payload.url
          ? payload.url
          : 'pagina'
    payload.content = `Testo non più nel contesto. Pagina già letta: ${name}.`
    payload.truncated = true
    message.content = JSON.stringify(payload)
    changed = true
  }
  return changed
}

/**
 * Sort order of the chat list: pinned first, then the most recently updated.
 *
 * @returns Negative if `a` goes first, as `Array.sort` expects.
 */
export function compareChats(a: Conversation, b: Conversation): number {
  const pinnedA = a.fissata ? 1 : 0
  const pinnedB = b.fissata ? 1 : 0
  if (pinnedA !== pinnedB) return pinnedB - pinnedA
  return b.updatedAt - a.updatedAt
}

/**
 * Applies the retention rules: drops expired and empty chats and sorts the rest.
 * Pinned chats are never dropped.
 *
 * @param conversations All the saved chats.
 * @param activeId The open chat, kept even while empty.
 * @param retentionDays Days since the last update; 0 keeps chats forever.
 * @param now Current time, passed in by the tests.
 * @returns The chats to keep and which one to show.
 */
export function retainChats(
  conversations: Conversation[],
  activeId: string | null,
  retentionDays: number,
  now = Date.now()
): { conversations: Conversation[]; activeId: string | null } {
  const cutoff = now - retentionDays * DAY
  const kept = conversations.filter((conversation) => {
    if (conversation.fissata) return true
    const empty = conversation.messages.length === 0
    if (empty && conversation.id !== activeId) return false
    if (retentionDays > 0 && conversation.updatedAt < cutoff) return false
    return true
  })
  const sorted = [...kept].sort(compareChats)
  const active =
    activeId && sorted.some((conversation) => conversation.id === activeId) ? activeId : (sorted[0]?.id ?? null)
  return { conversations: sorted, activeId: active }
}

export type Expiring = {
  /** The expiring chat. */
  chat: Conversation
  /** Calendar days left. 0: from today, at the next start of Fioca. */
  giorni: number
}

/**
 * The chats with messages that `retainChats` will remove within a few days, closest first.
 * It includes the ones already past due: they disappear only when Fioca is opened again.
 *
 * @param conversations All the chats.
 * @param retentionDays The retention setting; 0 or less means nothing expires.
 * @param now Current time, passed in by the tests.
 * @returns Each expiring chat with the days it has left.
 */
export function expiringChats(conversations: Conversation[], retentionDays: number, now = Date.now()): Expiring[] {
  if (retentionDays <= 0) return []
  // With very few days the warning must not come back as soon as one stops writing.
  const notice = Math.min(NOTICE_DAYS, retentionDays - 1)
  /** Start of the day of a timestamp, so that calendar days are compared. */
  const midnight = (when: number) => new Date(when).setHours(0, 0, 0, 0)
  return conversations
    .filter((chat) => !chat.fissata && chat.messages.length > 0)
    .sort((a, b) => a.updatedAt - b.updatedAt)
    .map((chat) => {
      const expiry = midnight(chat.updatedAt + retentionDays * DAY)
      // Rounded: when the clocks change a day does not last 24 hours.
      return { chat, giorni: Math.max(0, Math.round((expiry - midnight(now)) / DAY)) }
    })
    .filter((entry) => entry.giorni <= notice)
}

/**
 * Marks a chat as already warned about. It changes if something happens in the chat:
 * when it expires again, the warning comes back.
 *
 * @example expiryMark(chat) // 'a1b2:1765000000000'
 */
export function expiryMark(chat: Conversation): string {
  return `${chat.id}:${chat.updatedAt}`
}

/**
 * Tells whether to show the warning. Dismissing it («Va bene») hides it until a chat
 * not seen yet starts expiring.
 *
 * @param list The expiring chats.
 * @param seen Marks from `expiryMark` already dismissed.
 */
export function needsWarning(list: Expiring[], seen: string[]): boolean {
  return list.some(({ chat }) => !seen.includes(expiryMark(chat)))
}

/**
 * When a chat will be deleted, in words.
 *
 * @param days Days left.
 * @param texts Words of the language.
 * @example expiryWhen(1) // 'da domani'
 */
export function expiryWhen(days: number, texts: ExpiryTexts = TESTI.it.expiry): string {
  return texts.when(days)
}

/**
 * The sentence of the warning.
 *
 * @param list The expiring chats.
 * @param texts Words of the language.
 * @example expirySentence(list) // '2 chat si cancellano entro 3 giorni.'
 */
export function expirySentence(list: Expiring[], texts: ExpiryTexts = TESTI.it.expiry): string {
  const last = Math.max(0, ...list.map((entry) => entry.giorni))
  // With different days «tra 3 giorni» would be false for those that go earlier.
  const together = list.every((entry) => entry.giorni === last)
  return texts.sentence(list.length, together || !last ? texts.when(last) : texts.within(last))
}

/**
 * What to do to keep the expiring chats. Only two fit at the top: beyond that,
 * keeping chats forever is the only way left.
 *
 * @param count How many chats are expiring.
 * @param pinned How many are already pinned.
 * @param texts Words of the language.
 * @returns The advice.
 */
export function howToKeep(count: number, pinned: number, texts: ExpiryTexts = TESTI.it.expiry): string {
  const free = MAX_PINNED - pinned
  if (free <= 0) return texts.full(texts.forever)
  return count > free ? texts.onlyTwo(texts.pinHint, texts.forever) : texts.pinHint
}

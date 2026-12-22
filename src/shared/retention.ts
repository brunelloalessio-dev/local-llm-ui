import type { Conversation, OllamaMessage } from './types'
import { TESTI, type Testi } from './lingue/index'

/** The words of the expiry warnings in one language. */
type ExpiryTexts = Testi['expiry']

/** Page texts up to this many characters are left as they are. */
const PAGE_TEXT_MAX = 280
/** Start of the text that replaces a page once it is out of the context. */
const PAGE_GONE = 'Testo non più nel contesto. Pagina già letta: '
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
    payload.content = `${PAGE_GONE}${name}.`
    payload.truncated = true
    message.content = JSON.stringify(payload)
    changed = true
  }
  return changed
}

/**
 * The pages whose text the model no longer has, as `compactPages` left them.
 *
 * @param transcript What goes to the model.
 * @returns Titles (or addresses) of those pages, once each, in reading order.
 * @example droppedPages(chat.transcript) // ['Bonus mobili 2026 - Agenzia delle Entrate']
 */
export function droppedPages(transcript: OllamaMessage[]): string[] {
  const names: string[] = []
  for (const message of transcript) {
    if (message.role !== 'tool' || !message.content.includes(PAGE_GONE)) continue
    try {
      const { content } = JSON.parse(message.content) as { content?: unknown }
      if (typeof content !== 'string' || !content.startsWith(PAGE_GONE)) continue
      const name = content.slice(PAGE_GONE.length).replace(/\.$/, '')
      if (name && !names.includes(name)) names.push(name)
    } catch {
      continue
    }
  }
  return names
}

/** Words that point at a page, in the languages of the interface. */
const PAGE_WORDS = /\b(pagin[ae]|sit[oi]|articol[oi]|link|font[ei]|url|https?|pages?|sites?|articles?|sources?)\b/i

/**
 * Whether what is being written is about a page read earlier: it says «la pagina», «il sito»,
 * a link, or uses a long word of the page's title or address. The warning that the page is no longer
 * in memory matters only then.
 *
 * @param text The message being written.
 * @param pages Names of the pages the model no longer has, from `droppedPages`.
 * @returns True if the message seems to be about one of them.
 * @example namesPage('cosa dice la pagina?', ['Bonus mobili']) // true
 */
export function namesPage(text: string, pages: string[]): boolean {
  if (PAGE_WORDS.test(text)) return true
  const lower = text.toLocaleLowerCase()
  return pages.some((page) =>
    page
      .toLocaleLowerCase()
      .split(/[^\p{L}\p{N}]+/u)
      .some((word) => word.length >= 6 && lower.includes(word))
  )
}

/**
 * Sort order of the chat list: pinned first (in the order put by hand, if any), then the most recently updated.
 *
 * @returns Negative if `a` goes first, as `Array.sort` expects.
 */
export function compareChats(a: Conversation, b: Conversation): number {
  const pinnedA = a.fissata ? 1 : 0
  const pinnedB = b.fissata ? 1 : 0
  if (pinnedA !== pinnedB) return pinnedB - pinnedA
  if (pinnedA && a.pinOrder !== undefined && b.pinOrder !== undefined) return a.pinOrder - b.pinOrder
  return b.updatedAt - a.updatedAt
}

/**
 * How many days of warning a chat is owed. With very few retention days the warning must not
 * come back as soon as one stops writing.
 */
function noticeDays(retentionDays: number): number {
  return Math.max(0, Math.min(NOTICE_DAYS, retentionDays - 1))
}

/** Start of the day of a timestamp, so that calendar days are compared. */
function midnight(when: number): number {
  return new Date(when).setHours(0, 0, 0, 0)
}

/**
 * Tells whether a chat is older than the retention setting, warned about or not.
 * Pinned chats and a setting of 0 never are.
 *
 * @param chat The chat.
 * @param retentionDays The retention setting.
 * @param now Current time.
 */
export function isPastRetention(chat: Conversation, retentionDays: number, now = Date.now()): boolean {
  return !chat.fissata && retentionDays > 0 && chat.updatedAt < now - retentionDays * DAY
}

/**
 * The moment from which a chat may be deleted: its age, but never sooner than a few days after
 * the warning started. A chat not warned about yet counts as warned from now.
 * ! So a computer left off for weeks does not delete chats nobody was told about.
 */
function deletionTime(chat: Conversation, retentionDays: number, now: number): number {
  const due = chat.updatedAt + retentionDays * DAY
  const notice = noticeDays(retentionDays)
  if (!notice || !chat.messages.length) return due
  // A warning given before the chat was used again does not count.
  const since = chat.expiryNoticed?.updatedAt === chat.updatedAt ? chat.expiryNoticed.since : now
  return Math.max(due, since + notice * DAY)
}

/**
 * Records when the warning of each chat started, and forgets it for the chats no longer close
 * to expiring (used again, pinned, or more days chosen).
 *
 * @param conversations All the chats. ! Changed in place.
 * @param retentionDays The retention setting.
 * @param now Current time, passed in by the tests.
 * @returns True if something changed, so the chats must be saved.
 */
export function markExpiring(conversations: Conversation[], retentionDays: number, now = Date.now()): boolean {
  let changed = false
  for (const chat of conversations) {
    const close =
      retentionDays > 0 &&
      !chat.fissata &&
      chat.messages.length > 0 &&
      // Rounded: when the clocks change a day does not last 24 hours.
      Math.round((midnight(chat.updatedAt + retentionDays * DAY) - midnight(now)) / DAY) <= noticeDays(retentionDays)
    if (!close) {
      if (chat.expiryNoticed) {
        delete chat.expiryNoticed
        changed = true
      }
    } else if (chat.expiryNoticed?.updatedAt !== chat.updatedAt) {
      chat.expiryNoticed = { since: now, updatedAt: chat.updatedAt }
      changed = true
    }
  }
  return changed
}

/**
 * Applies the retention rules: drops expired and empty chats and sorts the rest.
 * Pinned chats are never dropped, nor are those whose warning has not lasted long enough.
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
  const kept = conversations.filter((conversation) => {
    if (conversation.fissata) return true
    const empty = conversation.messages.length === 0
    if (empty && conversation.id !== activeId) return false
    if (retentionDays > 0 && deletionTime(conversation, retentionDays, now) < now) return false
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
 * The days left count the warning each chat is still owed (see `markExpiring`).
 *
 * @param conversations All the chats.
 * @param retentionDays The retention setting; 0 or less means nothing expires.
 * @param now Current time, passed in by the tests.
 * @returns Each expiring chat with the days it has left.
 */
export function expiringChats(conversations: Conversation[], retentionDays: number, now = Date.now()): Expiring[] {
  if (retentionDays <= 0) return []
  const notice = noticeDays(retentionDays)
  return conversations
    .filter((chat) => !chat.fissata && chat.messages.length > 0)
    .sort((a, b) => a.updatedAt - b.updatedAt)
    .map((chat) => {
      const expiry = midnight(deletionTime(chat, retentionDays, now))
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
 * A chat written by an automation that nobody has answered: it holds only its request.
 */
function untouchedAutomation(chat: Conversation): boolean {
  return chat.automatic === true && chat.messages.filter((message) => message.role === 'user').length <= 1
}

/**
 * Tells whether to show the warning. Dismissing it («Va bene») hides it until a chat
 * not seen yet starts expiring. Automation chats never answered do not call for it: a daily
 * one would bring it back every day. They are still counted and listed.
 *
 * @param list The expiring chats.
 * @param seen Marks from `expiryMark` already dismissed.
 */
export function needsWarning(list: Expiring[], seen: string[]): boolean {
  return list.some(({ chat }) => !untouchedAutomation(chat) && !seen.includes(expiryMark(chat)))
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

import type { Testi } from '../../../../shared/lingue/index'
import { isSearching, passesFilters, type ChatSearch } from '../../../../shared/chatSearch'
import type { Conversation, Notebook } from '../../../../shared/types'

/**
 * The piece of a chat around the searched words, from any version of its messages.
 *
 * @param conversation chat to look into
 * @param search searched text, already lowercase
 * @returns a one-line excerpt, with a leading … if cut; empty if not found
 * @example estratto(chat, 'idraulico') // '…domani chiamo l’idraulico per il bagno'
 */
export function excerpt(conversation: Conversation, search: string): string {
  for (const message of conversation.messages) {
    const documents = message.documenti ?? (message.documento ? [message.documento] : [])
    // What was attached counts too: the words of a PDF or a Word file are searched like the messages.
    const texts = [
      message.content,
      ...(message.versioni || []).map((version) => version.content),
      // One letter would match every document: the attachments are searched from two letters on.
      ...(search.length > 1 ? documents.map((document) => document.testo) : [])
    ]
    for (const text of texts) {
      const lower = text.toLocaleLowerCase('it')
      const at = lower.indexOf(search)
      if (at < 0) continue
      const from = Math.max(0, at - 28)
      const cut = text
        .slice(from, at + search.length + 42)
        .replace(/\s+/g, ' ')
        .trim()
      return from > 0 ? `…${cut}` : cut
    }
  }
  return ''
}

/** Key of a heading in the chat list, which is also the key of its translated name. */
type DateGroup = keyof Testi['barra']['gruppi']

/**
 * Which date heading a chat goes under, counting calendar days and not hours.
 *
 * @param timestamp last change, in milliseconds
 * @returns 'oggi', 'ieri', 'settimana' (less than 7 days) or 'prima'
 */
function dateGroupOf(timestamp: number): DateGroup {
  const date = new Date(timestamp)
  const now = new Date()
  /** Midnight of that day, to compare dates without the time. @param value any moment of the day */
  const start = (value: Date) => new Date(value.getFullYear(), value.getMonth(), value.getDate()).getTime()
  const day = start(now)
  const then = start(date)
  const diff = Math.round((day - then) / 86400000)
  if (diff <= 0) return 'oggi'
  if (diff === 1) return 'ieri'
  if (diff < 7) return 'settimana'
  return 'prima'
}

/** localStorage key of the open folders. */
export const FOLDERS_KEY = 'lume-cartelle'

/**
 * Which folders are open, as remembered on this device.
 *
 * @returns project id to open flag; empty if nothing readable was saved
 */
export function rememberedFolders(): Record<string, boolean> {
  try {
    const saved = JSON.parse(localStorage.getItem(FOLDERS_KEY) || '{}') as unknown
    return saved && typeof saved === 'object' ? (saved as Record<string, boolean>) : {}
  } catch {
    return {}
  }
}

/** A date heading and the chats under it. */
export type Group = { id: DateGroup; items: Conversation[] }

/**
 * What the list shows for a search: pinned chats first, then the most recently changed.
 *
 * @param conversations all chats
 * @param projects project folders that exist
 * @param search what was typed, already split into words and filters
 * @returns the matching chats in order, the headings above the folders and those below
 */
export function listParts(
  conversations: Conversation[],
  projects: Notebook[],
  search: ChatSearch
): { visible: Conversation[]; top: Group[]; below: Group[] } {
  const needle = search.words
  const searching = isSearching(search)
  const visible = (
    searching
      ? conversations.filter(
          (conversation) =>
            passesFilters(search, conversation) &&
            (!needle ||
              conversation.title.toLocaleLowerCase('it').includes(needle) ||
              Boolean(excerpt(conversation, needle)))
        )
      : conversations
  )
    .slice()
    .sort((a, b) => {
      const pinnedA = a.fissata ? 1 : 0
      const pinnedB = b.fissata ? 1 : 0
      if (pinnedA !== pinnedB) return pinnedB - pinnedA
      return b.updatedAt - a.updatedAt
    })

  // While searching, folders disappear: all results are in a single list.
  const groups: Group[] = []
  for (const conversation of visible) {
    const inFolder = projects.some((project) => project.id === conversation.quadernoId)
    if (!searching && !conversation.fissata && inFolder) continue
    const id = conversation.fissata ? 'fissate' : dateGroupOf(conversation.updatedAt)
    const current = groups.find((group) => group.id === id)
    if (current) current.items.push(conversation)
    else groups.push({ id, items: [conversation] })
  }
  const top = searching ? [] : groups.filter((group) => group.id === 'fissate')
  const below = searching ? groups : groups.filter((group) => group.id !== 'fissate')
  return { visible, top, below }
}

import type { LucideIcon } from 'lucide-react'
import { listBookmarks } from '../../../../shared/bookmarks'
import type { Conversation } from '../../../../shared/types'
import { excerpt, listParts } from '../sidebar/chatList'

/** One line of the palette: a chat or another thing to open, or a command to run. */
export type PaletteItem = {
  id: string
  kind: 'chat' | 'thing' | 'inside' | 'command'
  label: string
  /** Small grey text after the label: where the words were found. */
  hint?: string
  icon?: LucideIcon
  run: () => void
}

/** How many chats the palette shows at most. */
const MAX_CHATS = 8

/**
 * The chats and commands that match what was typed, chats first.
 * With nothing typed the most recent chats and all the commands are shown.
 *
 * @param conversations all chats
 * @param commands every command, already named in the current language
 * @param query what was typed
 * @param open opens a chat
 * @param untitled name for a chat with an empty title
 * @param bookmarkWord the word that lists every bookmark ("Segnalibri"); bookmarks also match their own words
 * @returns the lines in the order shown
 */
export function paletteItems(
  conversations: Conversation[],
  commands: PaletteItem[],
  query: string,
  open: (id: string, search?: string) => void,
  untitled: string,
  bookmarkWord = ''
): PaletteItem[] {
  const needle = query.trim().toLocaleLowerCase('it')
  const chats = listParts(conversations, [], { words: needle, model: '', tag: '', after: 0, before: 0 }).visible.slice(
    0,
    MAX_CHATS
  )
  const chatItems = chats.map<PaletteItem>((chat) => {
    // A chat found by its text opens on those words, like the sidebar search.
    const inTitle = chat.title.toLocaleLowerCase('it').includes(needle)
    const found = needle && !inTitle ? excerpt(chat, needle) : ''
    return {
      id: `chat-${chat.id}`,
      kind: 'chat',
      label: chat.title || untitled,
      hint: found || undefined,
      run: () => open(chat.id, found ? needle : undefined)
    }
  })
  const commandItems = commands.filter((command) => command.label.toLocaleLowerCase('it').includes(needle))
  // The bookmark word (or its first letters) lists them all; other words find them by their text.
  const word = bookmarkWord.toLocaleLowerCase('it')
  const all = needle.length >= 3 && word.startsWith(needle)
  const marks = needle
    ? listBookmarks(conversations, all ? '' : needle)
        .slice(0, MAX_CHATS)
        .map<PaletteItem>((mark) => ({
          id: `bookmark-${mark.messageId}`,
          kind: 'chat',
          label: `★ ${mark.text || untitled}`,
          hint: mark.chatTitle || untitled,
          run: () => open(mark.chatId, mark.text.split(' ').slice(0, 3).join(' '))
        }))
    : []
  return [...marks, ...chatItems, ...commandItems]
}

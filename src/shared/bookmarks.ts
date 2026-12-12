import type { Conversation } from './types'

/** One bookmarked message, with the chat it is in. */
export type Bookmark = { chatId: string; chatTitle: string; messageId: string; text: string }

/** How many characters of the message are kept to recognise it. */
const SNIPPET = 90

/**
 * The bookmarked messages of all chats, the most recently changed chat first.
 *
 * @param conversations every chat
 * @param needle words to look for in the text or the chat's title; empty keeps them all
 * @returns the bookmarks that match
 */
export function listBookmarks(conversations: Conversation[], needle = ''): Bookmark[] {
  const words = needle.trim().toLocaleLowerCase('it')
  return [...conversations]
    .sort((a, b) => b.updatedAt - a.updatedAt)
    .flatMap((chat) =>
      chat.messages
        .filter((message) => message.starred)
        .map((message) => ({
          chatId: chat.id,
          chatTitle: chat.title,
          messageId: message.id,
          text: message.content.replace(/\s+/g, ' ').trim().slice(0, SNIPPET)
        }))
        .filter((mark) => !words || `${mark.text} ${mark.chatTitle}`.toLocaleLowerCase('it').includes(words))
    )
}

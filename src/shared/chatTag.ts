import { TAG_NAME_MAX } from './limits'
import { isObject, oneLine } from './validate'

/** The colours a chat can be marked with, in the order the menu shows them. ! Stored on disk: the names do not change. */
export const CHAT_TAGS = ['red', 'orange', 'green', 'blue', 'purple'] as const

/** One colour of a chat. */
export type ChatTag = (typeof CHAT_TAGS)[number]

/**
 * Reads a colour that arrived from outside (the network, an old file).
 *
 * @param value - anything
 * @returns the colour, or undefined when it is not one of ours
 */
export function readChatTag(value: unknown): ChatTag | undefined {
  return CHAT_TAGS.find((tag) => tag === value)
}

/** What the person calls each colour, such as «Lavoro» for red. A colour without a name is not there. */
export type TagNames = Partial<Record<ChatTag, string>>

/**
 * Reads the names of the colours, from the disk or from the network.
 *
 * @param value - not trusted
 * @returns the names that are there, on one line each
 * @example tagNamesFrom({ red: ' Lavoro ', pink: 'x', blue: '' }) // { red: 'Lavoro' }
 */
export function tagNamesFrom(value: unknown): TagNames {
  if (!isObject(value)) return {}
  return Object.fromEntries(
    CHAT_TAGS.flatMap((tag) => {
      const name = oneLine(value[tag], TAG_NAME_MAX)
      return name ? [[tag, name]] : []
    })
  )
}

/**
 * The colours the chats of the list have, in the order of the menu.
 *
 * @param chats - the chats of the list
 * @returns each colour once
 */
export const tagsInUse = (chats: { tag?: ChatTag }[]): ChatTag[] =>
  CHAT_TAGS.filter((tag) => chats.some((chat) => chat.tag === tag))

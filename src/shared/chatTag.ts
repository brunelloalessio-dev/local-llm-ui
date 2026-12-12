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

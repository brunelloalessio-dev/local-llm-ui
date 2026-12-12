/**
 * Walking back through the messages already sent in a chat, with the arrow keys, like a shell does.
 */

/**
 * The texts the user sent in a chat, newest first, without empty ones or the same text twice in a row.
 *
 * @param messages - the messages of the chat, oldest first
 * @returns what to offer when going back
 */
export function sentTexts(messages: { role: string; content: string }[]): string[] {
  const texts: string[] = []
  for (let i = messages.length - 1; i >= 0; i--) {
    const { role, content } = messages[i]
    if (role !== 'user' || !content.trim() || texts[texts.length - 1] === content) continue
    texts.push(content)
  }
  return texts
}

/**
 * Moves one step through the sent texts.
 *
 * @param sent - what `sentTexts` gave
 * @param position - where we are: -1 means the user's own draft, 0 the last message sent
 * @param direction - `up` goes back in time, `down` forward
 * @returns the new position and the text to show; `text` is null at -1, where the draft comes back
 * @example stepHistory(['b', 'a'], -1, 'up') // { position: 0, text: 'b' }
 */
export function stepHistory(
  sent: string[],
  position: number,
  direction: 'up' | 'down'
): { position: number; text: string | null } {
  if (!sent.length) return { position: -1, text: null }
  const next = Math.min(Math.max(position + (direction === 'up' ? 1 : -1), -1), sent.length - 1)
  return { position: next, text: next < 0 ? null : sent[next] }
}

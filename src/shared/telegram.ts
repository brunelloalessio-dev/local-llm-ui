import { TELEGRAM_MESSAGE_MAX } from './limits'

/**
 * The Telegram ids in a free text: digits only, no repeats, in order.
 *
 * @param text - what was typed, ids separated by commas, spaces or new lines
 * @returns the ids, at most 20
 * @example telegramIds('123, 456 123 abc') // ['123', '456']
 */
export function telegramIds(text: string): string[] {
  const ids = text.split(/[\s,;]+/).filter((id) => /^-?\d{1,20}$/.test(id))
  return [...new Set(ids)].slice(0, 20)
}

/**
 * Whether a Telegram id may write to the bot.
 * ! A bot that cannot tell who writes must answer nobody: an empty list lets no one in.
 *
 * @param users - the saved list, as text
 * @param id - the id of the sender
 * @returns true if the sender is on the list
 */
export function isAllowed(users: string, id: number | string): boolean {
  return telegramIds(users).includes(String(id))
}

/**
 * Cuts a long answer into messages Telegram accepts, at a paragraph, a line or a space when it can.
 *
 * @param text - the answer
 * @param max - the longest piece
 * @returns the pieces, none empty; one empty text gives none
 * @example splitReply('a'.repeat(5000)).length // 2
 */
export function splitReply(text: string, max = TELEGRAM_MESSAGE_MAX): string[] {
  const pieces: string[] = []
  let rest = text.trim()
  while (rest.length > max) {
    const window = rest.slice(0, max)
    const cut = Math.max(window.lastIndexOf('\n\n'), window.lastIndexOf('\n'), window.lastIndexOf(' '))
    const at = cut > max / 2 ? cut : max
    pieces.push(rest.slice(0, at).trim())
    rest = rest.slice(at).trim()
  }
  if (rest) pieces.push(rest)
  return pieces
}

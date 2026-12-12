import { TRASH_DAYS, TRASH_MAX } from './limits'
import type { Conversation } from './types'

/** A deleted chat waiting in the bin. */
export type TrashedChat = { at: number; chat: Conversation }

/** One line of the bin as the screen shows it: no messages. */
export type TrashLine = { id: string; title: string; at: number; messages: number }

const DAY = 86_400_000

/**
 * The bin without what is too old or beyond the limit; the newest stay.
 *
 * @param bin the bin as stored
 * @param now the current moment, in milliseconds
 * @returns the entries to keep, newest first
 */
export function purgedTrash(bin: TrashedChat[], now: number): TrashedChat[] {
  return bin
    .filter((entry) => now - entry.at < TRASH_DAYS * DAY)
    .sort((a, b) => b.at - a.at)
    .slice(0, TRASH_MAX)
}

/**
 * How many whole days a chat still has in the bin, at least one.
 *
 * @param at when it was deleted
 * @param now the current moment
 * @returns days left
 * @example daysLeftInTrash(Date.now() - 2 * 86_400_000, Date.now()) // 5
 */
export function daysLeftInTrash(at: number, now: number): number {
  return Math.max(1, Math.ceil(TRASH_DAYS - (now - at) / DAY))
}

/**
 * The lines the bin screen shows.
 *
 * @param bin the bin as stored
 * @returns one line per chat, newest first
 */
export function trashLines(bin: TrashedChat[]): TrashLine[] {
  return bin.map(({ at, chat }) => ({ id: chat.id, title: chat.title, at, messages: chat.messages.length }))
}

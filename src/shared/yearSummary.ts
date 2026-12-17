import type { Conversation } from './types'

/** The numbers of «Your year with Fioca». Only counts: no text of any chat. */
export type YearSummary = {
  year: number
  /** Chats started in the year, without the ones an automation wrote. */
  chats: number
  /** Chats an automation wrote in the year. */
  automatic: number
  /** Messages the person sent. */
  sent: number
  /** Answers the model wrote. */
  answers: number
  /** The day with most messages sent, as a local YYYY-MM-DD, and how many. */
  busiest: { day: string; count: number } | null
  /** The model with most answers. */
  topModel: string | null
  /** Days chats are kept; 0 for ever. Older chats may be gone, so the numbers can be short. */
  keptDays: number
}

/** @returns the local day of a moment, as YYYY-MM-DD */
function dayKey(at: number): string {
  const date = new Date(at)
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}

/**
 * Counts what was done with Fioca in a year, from the chats still on the computer.
 *
 * @param chats - the saved chats, any order
 * @param year - the calendar year to count
 * @param keptDays - how many days chats are kept (0 for ever), only passed through for the note
 * @returns the numbers
 * @example yearSummary([], 2026, 0).chats // 0
 */
export function yearSummary(chats: Conversation[], year: number, keptDays: number): YearSummary {
  const out: YearSummary = {
    year,
    chats: 0,
    automatic: 0,
    sent: 0,
    answers: 0,
    busiest: null,
    topModel: null,
    keptDays
  }
  const days = new Map<string, number>()
  const models = new Map<string, number>()
  for (const chat of chats) {
    if (chat.temporary) continue
    if (new Date(chat.createdAt).getFullYear() === year) {
      if (chat.automatic) out.automatic += 1
      else out.chats += 1
    }
    for (const message of chat.messages) {
      const at = message.at ?? chat.createdAt
      if (new Date(at).getFullYear() !== year) continue
      if (message.role === 'user') {
        out.sent += 1
        const key = dayKey(at)
        days.set(key, (days.get(key) ?? 0) + 1)
      } else if (!message.error && message.content) {
        out.answers += 1
        if (message.modello) models.set(message.modello, (models.get(message.modello) ?? 0) + 1)
      }
    }
  }
  // The earlier day wins a tie, so the number does not jump between two openings.
  for (const [day, count] of [...days].sort((a, b) => a[0].localeCompare(b[0])))
    if (!out.busiest || count > out.busiest.count) out.busiest = { day, count }
  let best = 0
  for (const [model, count] of [...models].sort((a, b) => a[0].localeCompare(b[0])))
    if (count > best) {
      best = count
      out.topModel = model
    }
  return out
}

/** @returns the calendar year of the computer's clock, for the title of the window */
export const currentYear = (): number => new Date().getFullYear()

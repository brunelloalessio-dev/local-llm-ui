/**
 * «Linea del tempo» of a project (proposal A of 24/12/2026): its deadlines, the events added from its chats and its
 * documents, on one row of twelve months. The program puts it together without a model. Logic only.
 */
import { daysTo } from './deadlines'
import { localDay } from './dayKey'
import type { DossierDay } from './dossier'
import { eventsOf } from './eventList'
import { TIMELINE_MONTHS, TIMELINE_MONTHS_BEFORE, TIMELINE_SOON_DAYS } from './limits'
import type { Conversation } from './types'

/** One thing on the row. `soon`: it comes within a month. */
export type TimelineItem = { day: string; soon: boolean } & (
  | { kind: 'due'; due: DossierDay }
  | { kind: 'event'; what: string; chatId: string }
  | { kind: 'document'; name: string }
)

/** A month of the row: `key` is `yyyy-MM`, `days` how many it has. */
export type TimelineMonth = { key: string; days: number; items: TimelineItem[] }

/** What the row is made of. */
type Things = {
  days: DossierDay[]
  documents: { name: string; addedAt: number }[]
  chats: Pick<Conversation, 'id' | 'messages'>[]
}

/** The events of the chats that were really added to the Calendar. ! One only proposed is not an appointment. */
const addedEvents = (chats: Things['chats']) =>
  chats.flatMap(({ id, messages }) =>
    messages.flatMap((message) =>
      eventsOf(message)
        .filter(({ state }) => state === 'added')
        .map(({ proposal }) => ({ day: proposal.start.slice(0, 10), what: proposal.title, chatId: id }))
    )
  )

/**
 * Puts the things of a project on the months, from a few before this one to those of the next year.
 *
 * @param things - the days of the dossier, the documents and the chats of the project
 * @param now - today
 * @returns the months in order, each with its things by day; empty when there is nothing on any of them
 */
export function timelineOf({ days, documents, chats }: Things, now: Date): TimelineMonth[] {
  const soon = (day: string) => daysTo(day, now) >= 0 && daysTo(day, now) <= TIMELINE_SOON_DAYS
  const all: TimelineItem[] = [
    ...days.map((due) => ({ kind: 'due' as const, day: due.day, soon: soon(due.day), due })),
    ...addedEvents(chats).map((event) => ({ kind: 'event' as const, soon: soon(event.day), ...event })),
    ...documents.map(({ name, addedAt }) => ({
      kind: 'document' as const,
      day: localDay(new Date(addedAt)),
      soon: false,
      name
    }))
  ].sort((a, b) => a.day.localeCompare(b.day))
  const months = Array.from({ length: TIMELINE_MONTHS }, (_, at) => {
    const first = new Date(now.getFullYear(), now.getMonth() - TIMELINE_MONTHS_BEFORE + at, 1)
    const key = localDay(first).slice(0, 7)
    return {
      key,
      days: new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate(),
      items: all.filter(({ day }) => day.startsWith(`${key}-`))
    }
  })
  return months.some(({ items }) => items.length) ? months : []
}

/**
 * The month open to begin with: the first with something still to come, else none.
 *
 * @param months - from `timelineOf`
 * @param now - today
 * @returns its key, or empty
 */
export function firstMonth(months: TimelineMonth[], now: Date): string {
  const today = localDay(now)
  return months.find(({ items }) => items.some(({ kind, day }) => kind !== 'document' && day >= today))?.key ?? ''
}

/** Where a day is inside its month, from 0 to 1. @example placeIn('2027-01-16', 31) // 0.5 */
export const placeIn = (day: string, days: number): number => (Number(day.slice(8, 10)) - 0.5) / days

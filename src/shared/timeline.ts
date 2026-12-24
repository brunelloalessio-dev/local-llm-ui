/**
 * «Linea del tempo» of a project (proposal A of 24/12/2026): its deadlines, the events added from its chats and its
 * documents, on one row of twelve months; and «I prossimi mesi», the same row for all the projects in the week sheet.
 * The program puts them together without a model. Logic only.
 */
import { daysTo, type ListedDeadline } from './deadlines'
import { localDay } from './dayKey'
import type { DossierDay } from './dossier'
import { eventsOf } from './eventList'
import { TIMELINE_MONTHS, TIMELINE_MONTHS_BEFORE, TIMELINE_SOON_DAYS } from './limits'
import type { Conversation, Notebook } from './types'

/** The project something is of, on a row that holds more than one. */
export type TimelineProject = { id: string; name: string }

/** One thing on the row. `soon`: it comes within a month. `project` is there only when the row is not of one project. */
export type TimelineItem = { day: string; soon: boolean; project?: TimelineProject } & (
  | { kind: 'due'; due: DossierDay }
  | { kind: 'event'; what: string; chatId: string }
  | { kind: 'document'; name: string }
)

/** A month of the row: `key` is `yyyy-MM`, `days` how many it has. */
export type TimelineMonth = { key: string; days: number; items: TimelineItem[] }

/** What the row is made of. */
type Things = {
  days: (DossierDay & { project?: TimelineProject })[]
  documents: { name: string; addedAt: number }[]
  chats: (Pick<Conversation, 'id' | 'messages'> & { project?: TimelineProject })[]
}

/** The events of the chats that were really added to the Calendar. ! One only proposed is not an appointment. */
const addedEvents = (chats: Things['chats']) =>
  chats.flatMap(({ id, messages, project }) =>
    messages.flatMap((message) =>
      eventsOf(message)
        .filter(({ state }) => state === 'added')
        .map(({ proposal }) => ({ day: proposal.start.slice(0, 10), what: proposal.title, chatId: id, project }))
    )
  )

/**
 * Puts things on twelve months, from a few before this one on.
 *
 * @param things - the days of the dossier, the documents and the chats of the project
 * @param now - today
 * @param before - how many months already gone come first
 * @returns the months in order, each with its things by day; empty when there is nothing on any of them
 */
export function timelineOf(
  { days, documents, chats }: Things,
  now: Date,
  before = TIMELINE_MONTHS_BEFORE
): TimelineMonth[] {
  const soon = (day: string) => daysTo(day, now) >= 0 && daysTo(day, now) <= TIMELINE_SOON_DAYS
  const all: TimelineItem[] = [
    ...days.map((due) => ({ kind: 'due' as const, day: due.day, soon: soon(due.day), project: due.project, due })),
    ...addedEvents(chats).map((event) => ({ kind: 'event' as const, soon: soon(event.day), ...event })),
    ...documents.map(({ name, addedAt }) => ({
      kind: 'document' as const,
      day: localDay(new Date(addedAt)),
      soon: false,
      name
    }))
  ].sort((a, b) => a.day.localeCompare(b.day))
  const months = Array.from({ length: TIMELINE_MONTHS }, (_, at) => {
    const first = new Date(now.getFullYear(), now.getMonth() - before + at, 1)
    const key = localDay(first).slice(0, 7)
    return {
      key,
      days: new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate(),
      items: all.filter(({ day }) => day.startsWith(`${key}-`))
    }
  })
  return months.some(({ items }) => items.length) ? months : []
}

/** What the computer and the chats know of every project. */
type AllProjects = {
  deadlines: ListedDeadline[]
  chats: Pick<Conversation, 'id' | 'messages' | 'quadernoId' | 'repoId'>[]
  projects: Pick<Notebook, 'id' | 'nome'>[]
}

/**
 * The coming months of all the projects together, for the week sheet: from this month on, and only from today.
 *
 * @param all - the deadlines of the documents, the chats and the names of the projects
 * @param now - today
 * @returns the months, or none when nothing comes in any of them
 */
export function comingMonths({ deadlines, chats, projects }: AllProjects, now: Date): TimelineMonth[] {
  const today = localDay(now)
  /** The project of a chat, unless it is gone. */
  const projectOf = (id?: string): TimelineProject | undefined => {
    const found = projects.find((project) => project.id === id)
    return found && { id: found.id, name: found.nome }
  }
  const months = timelineOf(
    {
      days: deadlines.map((due) => ({ ...due, project: { id: due.projectId, name: due.project } })),
      documents: [],
      chats: chats
        .filter(({ repoId }) => !repoId)
        .map(({ id, messages, quadernoId }) => ({ id, messages, project: projectOf(quadernoId) }))
    },
    now,
    0
  ).map((month) => ({ ...month, items: month.items.filter(({ day }) => day >= today) }))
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

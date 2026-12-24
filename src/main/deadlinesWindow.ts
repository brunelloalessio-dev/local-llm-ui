/**
 * The deadlines of the documents of every project, for the week sheet. No model is used.
 *
 * ! Only the window asks (IPC), never `operations.ts`: like the texts of the documents they do not travel. The page
 * names a deadline by its mark, and the title and day of a reminder are worked out here again.
 */
import { createHash } from 'node:crypto'
import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { app, ipcMain } from 'electron'
import type { EventProposal } from '../shared/calendarEvent'
import {
  dayWords,
  documentDeadlines,
  reminderDay,
  type Deadline,
  type ListedDeadline,
  type RemindOutcome
} from '../shared/deadlines'
import { DIARY_PROJECT } from '../shared/diary'
import { DEADLINES_HIDDEN_MAX, EVENT_TITLE_MAX, REMINDER_BEFORE_MAX } from '../shared/limits'
import { boundedText, oneLine } from '../shared/validate'
import { writeEvent } from './eventDecision'
import { computerTexts } from './language'
import { projectDocuments } from './projectDocuments'
import { calendarWriteOn } from './reply/calendarCall'
import { replaceFile } from './storage/disk'
import { getSettings } from './store'

/** Where the marks of the wrong ones are. ! Only hashes: nothing of a document can be read from them. */
const hiddenFile = () => join(app.getPath('userData'), 'hidden-deadlines.json')

/** @returns the marks taken away; none when the file is missing or damaged */
function hiddenMarks(): string[] {
  try {
    const saved: unknown = JSON.parse(readFileSync(hiddenFile(), 'utf8'))
    return Array.isArray(saved) ? saved.map((mark) => boundedText(mark, 64)).filter(Boolean) : []
  } catch {
    return []
  }
}

/** @returns every deadline of every project, the wrong ones too, from the nearest */
function allDeadlines(now: Date): ListedDeadline[] {
  // ! Not in the diary: every page begins with a date, and «scade» there is a memory, not a paper.
  return getSettings()
    .quaderni.filter(({ id }) => id !== DIARY_PROJECT)
    .flatMap(({ id, nome }) =>
      projectDocuments(id).flatMap((doc) =>
        documentDeadlines(doc, now).map((item) => ({
          ...item,
          projectId: id,
          project: nome,
          mark: createHash('sha256').update([id, doc.name, item.day, item.kind, item.what].join('\n')).digest('hex')
        }))
      )
    )
    .sort((a, b) => a.day.localeCompare(b.day))
}

/**
 * The deadlines to show.
 *
 * @param now - today
 * @returns them without those taken away
 */
export function listedDeadlines(now = new Date()): ListedDeadline[] {
  const hidden = new Set(hiddenMarks())
  return allDeadlines(now).filter(({ mark }) => !hidden.has(mark))
}

/**
 * Takes a deadline away for good, or brings it back.
 *
 * @param mark - which one, not trusted
 * @param hidden - true to take it away
 */
export function hideDeadline(mark: unknown, hidden: unknown): void {
  const name = boundedText(mark, 64)
  if (!/^[0-9a-f]{64}$/.test(name)) return
  const others = hiddenMarks().filter((known) => known !== name)
  const marks = hidden === true ? [...others, name].slice(-DEADLINES_HIDDEN_MAX) : others
  writeFileSync(`${hiddenFile()}.tmp`, JSON.stringify(marks))
  replaceFile(`${hiddenFile()}.tmp`, hiddenFile())
}

/**
 * A reminder for a whole day. Away from the Mac there are no Reminders: a file for the calendar opens.
 *
 * @param title - its words
 * @param day - `yyyy-MM-dd`
 * @param notes - where it comes from
 * @returns the proposal, ready for `writeEvent`
 */
export function dayReminder(title: string, day: string, notes: string): EventProposal {
  const proposal: EventProposal = { title: oneLine(title, EVENT_TITLE_MAX), start: day, end: day, allDay: true, notes }
  return process.platform === 'darwin' ? { ...proposal, reminder: true } : { ...proposal, opensFile: true }
}

/**
 * The reminder of a deadline, as it is written and as the sheet shows it.
 *
 * @param item - the deadline
 * @param before - how many days before
 * @param now - today
 * @returns the proposal, or null when that day is past
 */
export function deadlineReminder(item: Deadline, before: number, now: Date): EventProposal | null {
  const day = reminderDay(item.day, before, now)
  if (!day) return null
  const words = computerTexts().week.deadlines
  const due = dayWords(item.day, words.locale, now)
  const notes = item.page === null ? item.document : `${item.document} · p. ${item.page}`
  return dayReminder(words.reminder(words.kinds[item.kind], item.what, due), day, notes)
}

/**
 * Adds the reminder of a deadline. ! Only from the click on «Add».
 *
 * @param mark - which deadline, not trusted
 * @param before - how many days before, not trusted
 * @returns whether it was added, and why not
 */
export async function remindDeadline(mark: unknown, before: unknown): Promise<RemindOutcome> {
  const words = computerTexts()
  const now = new Date()
  const item = allDeadlines(now).find((known) => known.mark === mark)
  const days =
    Number.isInteger(before) && (before as number) >= 0 && (before as number) <= REMINDER_BEFORE_MAX
      ? (before as number)
      : 0
  const proposal = item && deadlineReminder(item, days, now)
  if (!proposal) return { ok: false, errore: words.week.deadlines.gone }
  if (!calendarWriteOn(getSettings())) return { ok: false, errore: words.week.deadlines.writeOff }
  const problem = await writeEvent(proposal)
  return problem ? { ok: false, errore: problem } : { ok: true, ...(proposal.opensFile && { file: true }) }
}

ipcMain.handle('deadlines:list', () => ({ items: listedDeadlines(), reminders: process.platform === 'darwin' }))
ipcMain.handle('deadlines:hide', (_event, mark: unknown, hidden: unknown) => hideDeadline(mark, hidden))
ipcMain.handle('deadlines:remind', (_event, mark: unknown, before: unknown) => remindDeadline(mark, before))

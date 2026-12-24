/**
 * «Diario» (proposal A of 24/12/2026): two minutes in the evening, dictated or written, kept as the documents of a project
 * of their own, one for each year. So the search of the project finds them, and they are encrypted with the chats.
 * Logic only.
 *
 * ! Only the window reads and writes it (IPC), never `operations.ts`: like every document of a project it does not travel.
 */
import { localDay } from './dayKey'
import { PROJECT_DOCUMENT_CHARS } from './limits'
import { fold } from './memorySearch'
import { DAY_MARK } from './partMark'
import { isText, realDay } from './validate'

/** The project of the diary. ! Saved in the settings and in the name of its file: it does not change. */
export const DIARY_PROJECT = 'diario'

/** A page: what was said on a day, `yyyy-MM-dd`. */
export type DiaryPage = { day: string; text: string }

/** What the diary answers: its pages, the latest first, or why it could not be written. */
export type DiaryAnswer = { pages: DiaryPage[]; problem?: string }

/** The told words in order, or why not: the model is not on this computer, a reply is being written, no answer. */
export type DiaryTidyAnswer = { ok: true; text: string } | { ok: false; reason: 'online' | 'busy' | 'failed' }

/** The part of `window.lume` for the diary. Only the computer's window has it. */
export type DiaryApi = {
  diary?: {
    read: () => Promise<DiaryAnswer>
    /** Adds something to the page of the day it was begun; that day counts only when it is today or yesterday. */
    add: (text: string, day: string) => Promise<DiaryAnswer>
    /** Writes a page again; empty, it goes away. */
    change: (day: string, text: string) => Promise<DiaryAnswer>
    /** Takes the hesitations out of what was told and adds punctuation. ! It writes nothing: no page and no chat. */
    tidy: (text: string) => Promise<DiaryTidyAnswer>
    /** Deletes every page, once the project of the diary was deleted here. While the project is there it does nothing. */
    forget: () => Promise<void>
  }
}

/** «[pagina 3]» and «[capitolo 2]», which the program reads as the parts of a book, also when they are not closed. */
const PART_LIKE = /\[((?:pagina|capitolo) \d[^\]\n]*)(\]?)/g

/**
 * A text as a page keeps it: without empty lines, which divide the pages in the document, and without what looks like the
 * mark of a page of a book. ! Never cut: whoever writes it says when it is too long.
 *
 * @param value - what was said or written, not trusted
 * @returns it, clean
 */
export const pageText = (value: unknown): string =>
  (isText(value) ? value : '')
    .replace(/\r/g, '')
    .replace(PART_LIKE, (_all, words: string, end: string) => `(${words}${end && ')'}`)
    .replace(/[ \t]+$/gm, '')
    .replace(/\n{2,}/g, '\n')
    .trim()

/**
 * The pages of a document of the diary.
 *
 * @param text - the document
 * @returns them, in the order they are written; what has no day is left out
 */
export const pagesIn = (text: string): DiaryPage[] =>
  text.split(/\n{2,}/).flatMap((block) => {
    const mark = DAY_MARK.exec(block)
    const day = realDay(mark?.[1])
    const words = mark ? block.slice(mark[0].length).trim() : ''
    return day && words ? [{ day, text: words }] : []
  })

/** The id of a document of the diary: its year, and which one of that year from the second on. ! Saved on disk. */
const OWN_ID = /^diario-\d{4}(?:-\d+)?$/

/** What the documents were called before they had an id of their own (24/12/2026). */
const OLD_NAME = /^(?:Diario|Diary) \d{4}(?: \d+)?$/

/**
 * Whether a document was written by the diary. ! A file somebody added to the project, also one that begins with a date,
 * is not: it is never read as pages nor written over.
 *
 * @param document - a document of the project
 * @returns true for its own; one of the first day, without the id, only when every block of it is a page
 */
export function isDiaryDocument({ id, name, text }: { id: string; name: string; text: string }): boolean {
  if (OWN_ID.test(id)) return true
  const blocks = text.split(/\n{2,}/).filter((block) => block.trim())
  return OLD_NAME.test(name) && blocks.length > 0 && pagesIn(text).length === blocks.length
}

/**
 * The day a new page goes on: the one it was begun, also when it is kept just after midnight.
 *
 * @param value - the day it was begun, not trusted
 * @param now - the current moment
 * @returns yesterday when it is that, otherwise today
 */
export function pageDay(value: unknown, now = new Date()): string {
  const yesterday = localDay(new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1))
  return value === yesterday ? yesterday : localDay(now)
}

/**
 * The documents of a year: one, or more when it is too long for one, which the reading would throw away.
 *
 * @param pages - the pages of that year
 * @param locale - such as `it-IT`
 * @param size - the most characters a document holds
 * @returns their texts, from the first day
 */
export function yearTexts(pages: DiaryPage[], locale: string, size = PROJECT_DOCUMENT_CHARS): string[] {
  const texts: string[] = []
  for (const page of [...pages].sort((a, b) => a.day.localeCompare(b.day))) {
    const text = diaryText([page], locale)
    const last = texts.at(-1)
    if (last !== undefined && last.length + text.length + 2 <= size) texts[texts.length - 1] = `${last}\n\n${text}`
    else texts.push(text)
  }
  return texts
}

/**
 * A page being corrected, after something else was added under it meanwhile: the addition is not lost.
 *
 * @param edited - the text in the box
 * @param from - the page as it was when it was opened
 * @param now - the page as it is
 * @returns the text to show in the box
 * @example rebased('Cena da Marta.', 'Cena', 'Cena\nPoi a letto.') // 'Cena da Marta.\nPoi a letto.'
 */
export function rebased(edited: string, from: string, now: string): string {
  if (from === now) return edited
  // Not an addition: all of it goes under, twice is better than never.
  const more = now.startsWith(`${from}\n`) ? now.slice(from.length + 1) : now
  return edited.trim() ? `${edited}\n${more}` : more
}

/**
 * The document of a year. Each page begins with its day, also in words: «a dicembre» finds it.
 *
 * @param pages - the pages of that year
 * @param locale - such as `it-IT`
 * @returns the text, from the first day
 */
export const diaryText = (pages: DiaryPage[], locale: string): string =>
  [...pages]
    .sort((a, b) => a.day.localeCompare(b.day))
    .map(({ day, text }) => {
      const words = new Date(`${day}T12:00:00`).toLocaleDateString(locale, {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric'
      })
      return `[${day}, ${words}] ${text}`
    })
    .join('\n\n')

/**
 * The pages after something was said today: a second time goes under the first.
 *
 * @param pages - the pages there are
 * @param day - today
 * @param text - what was said
 * @returns the pages
 */
export function withAdded(pages: DiaryPage[], day: string, text: string): DiaryPage[] {
  const before = pages.find((page) => page.day === day)
  return withChanged(pages, day, before ? `${before.text}\n${text}` : text)
}

/**
 * The pages after one was written again.
 *
 * @param pages - the pages there are
 * @param day - which one
 * @param text - its new text; empty takes it away
 * @returns the pages, the latest first
 */
export function withChanged(pages: DiaryPage[], day: string, text: string): DiaryPage[] {
  const clean = pageText(text)
  const others = pages.filter((page) => page.day !== day)
  return [...others, ...(clean ? [{ day, text: clean }] : [])].sort((a, b) => b.day.localeCompare(a.day))
}

/**
 * How far the months of the diary go.
 *
 * @param pages - the pages there are, in any order
 * @param today - `yyyy-MM-dd`
 * @returns a day of the first month and one of the last: never past today, also with a page written by a wrong clock
 */
export function diarySpan(pages: DiaryPage[], today: string): { from: string; to: string } {
  const from = pages.reduce((first, { day }) => (day < first ? day : first), today)
  return { from, to: today }
}

/** The pages with every word of a search, whatever the accents. */
export function foundPages(pages: DiaryPage[], query: string, locale: string): DiaryPage[] {
  const words = fold(query).split(/\s+/).filter(Boolean)
  if (!words.length) return pages
  return pages.filter((page) => {
    const text = fold(diaryText([page], locale))
    return words.every((word) => text.includes(word))
  })
}

/** A page written the same day some time ago. */
export type DiaryMemory = { ago: 'month' | 'year'; page: DiaryPage }

/**
 * The pages of the same day one month and one year before, those that are there. A day that month does not have (31
 * April, 29 February) finds nothing.
 *
 * @param pages - every page
 * @param today - `aaaa-mm-gg`
 * @returns the month first, then the year
 * @example sameDayBefore(pages, '2026-12-24') // the pages of 2026-11-24 and 2025-12-24
 */
export function sameDayBefore(pages: DiaryPage[], today: string): DiaryMemory[] {
  const [year, month, day] = today.split('-').map(Number)
  const pad = (value: number) => String(value).padStart(2, '0')
  const wanted = [
    ['month', `${month === 1 ? year - 1 : year}-${pad(month === 1 ? 12 : month - 1)}-${pad(day)}`],
    ['year', `${year - 1}-${pad(month)}-${pad(day)}`]
  ] as const
  return wanted.flatMap(([ago, when]) => {
    const page = pages.find((one) => one.day === when)
    return page ? [{ ago, page }] : []
  })
}

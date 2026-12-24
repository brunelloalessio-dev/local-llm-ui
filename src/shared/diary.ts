/**
 * «Diario» (proposal A of 24/12/2026): two minutes in the evening, dictated or written, kept as the documents of a project
 * of their own, one for each year. So the search of the project finds them, and they are encrypted with the chats.
 * Logic only.
 *
 * ! Only the window reads and writes it (IPC), never `operations.ts`: like every document of a project it does not travel.
 */
import { DIARY_PAGE_MAX } from './limits'
import { fold } from './memorySearch'
import { DAY_MARK } from './partMark'
import { cutText, realDay } from './validate'

/** The project of the diary. ! Saved in the settings and in the name of its file: it does not change. */
export const DIARY_PROJECT = 'diario'

/** A page: what was said on a day, `yyyy-MM-dd`. */
export type DiaryPage = { day: string; text: string }

/** What the diary answers: its pages, the latest first, or why it could not be written. */
export type DiaryAnswer = { pages: DiaryPage[]; problem?: string }

/** The part of `window.lume` for the diary. Only the computer's window has it. */
export type DiaryApi = {
  diary?: {
    read: () => Promise<DiaryAnswer>
    /** Adds something to the page of today. */
    add: (text: string) => Promise<DiaryAnswer>
    /** Writes a page again; empty, it goes away. */
    change: (day: string, text: string) => Promise<DiaryAnswer>
  }
}

/**
 * A text as a page keeps it: without empty lines, which divide the pages in the document.
 *
 * @param value - what was said or written, not trusted
 * @returns it, cut at `DIARY_PAGE_MAX`
 */
export const pageText = (value: unknown): string =>
  cutText(value, DIARY_PAGE_MAX)
    .replace(/\r/g, '')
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

/** The pages with every word of a search, whatever the accents. */
export function foundPages(pages: DiaryPage[], query: string, locale: string): DiaryPage[] {
  const words = fold(query).split(/\s+/).filter(Boolean)
  if (!words.length) return pages
  return pages.filter((page) => {
    const text = fold(diaryText([page], locale))
    return words.every((word) => text.includes(word))
  })
}

// The diary on disk: one document for each year in a project of its own, made the first time a page is kept. The audio is
// never written: only the words come here. ! Only the window asks (IPC), never `operations.ts`.
import { ipcMain } from 'electron'
import {
  DIARY_PROJECT,
  isDiaryDocument,
  pageDay,
  pagesIn,
  pageText,
  withAdded,
  withChanged,
  yearTexts,
  type DiaryAnswer,
  type DiaryPage,
  type DiaryTidyAnswer
} from '../shared/diary'
import { canTidy, tidyPrompt, tidyResult } from '../shared/dictationTidy'
import { DIARY_PAGE_MAX, DIARY_TIDY_TIMEOUT_MS, MAX_PROJECTS, PROJECT_DOCUMENTS_MAX } from '../shared/limits'
import { realDay } from '../shared/validate'
import { replyInProgress } from './chat'
import { externalDestination } from './computerFiles'
import { publish } from './eventStream'
import { computerTexts } from './language'
import { askOnce } from './ollama'
import { documentsUnreadable, projectDocuments, saveProjectDocuments } from './projectDocuments'
import { isLocked } from './storage/dataKey'
import { getSettings, updateSettings } from './store'

/** @returns every page, the latest first */
const allPages = (): DiaryPage[] =>
  projectDocuments(DIARY_PROJECT)
    .filter(isDiaryDocument)
    .flatMap(({ text }) => pagesIn(text))
    .sort((a, b) => b.day.localeCompare(a.day))

/**
 * Whether something was written on a day, to know if the evening notice is needed. ! With the chats locked the pages
 * cannot be read, and the diary cannot be written either: it counts as done, so that nobody is called for nothing.
 */
export const wroteOn = (day: string): boolean => isLocked() || allPages().some((page) => page.day === day)

/** Makes the project of the diary, if it is not there. @returns why it could not, or empty */
function readyProject(): string {
  const { quaderni: projects } = getSettings()
  if (projects.some(({ id }) => id === DIARY_PROJECT)) return ''
  const words = computerTexts()
  // The first one is not a project: it holds the chats outside the folders.
  if (projects.length > MAX_PROJECTS) return words.barra.troppiProgetti(MAX_PROJECTS)
  updateSettings({ quaderni: [...projects, { id: DIARY_PROJECT, nome: words.diary.title, nota: '' }] })
  return ''
}

/**
 * Writes the pages, a document or more for each year. ! The other documents someone may have put in the project stay as they are, and
 * whatever would not be read again whole is not written at all: the words stay in the box.
 *
 * @param pages - every page, after the change
 * @param day - the day that changed
 * @returns the pages, or why nothing was written
 */
function keep(pages: DiaryPage[], day: string): DiaryAnswer {
  const words = computerTexts()
  if (isLocked()) return { pages: [], problem: words.projectDocuments.locked }
  if ((pages.find((page) => page.day === day)?.text.length ?? 0) > DIARY_PAGE_MAX)
    return { pages: allPages(), problem: words.diary.pageFull(DIARY_PAGE_MAX) }
  const documents = projectDocuments(DIARY_PROJECT)
  const others = documents.filter((one) => !isDiaryDocument(one))
  const written = [...new Set(pages.map((page) => page.day.slice(0, 4)))].flatMap((year) =>
    yearTexts(
      pages.filter((page) => page.day.startsWith(`${year}-`)),
      words.week.deadlines.locale
    ).map((text, at) => {
      const id = at ? `diario-${year}-${at + 1}` : `diario-${year}`
      const name = `${words.diary.title} ${year}${at ? ` (${at + 1})` : ''}`
      return { id, name, text, addedAt: documents.find((one) => one.id === id)?.addedAt ?? Date.now() }
    })
  )
  if (others.length + written.length > PROJECT_DOCUMENTS_MAX)
    return { pages: allPages(), problem: words.projectDocuments.full(PROJECT_DOCUMENTS_MAX) }
  const problem = readyProject()
  if (problem) return { pages: allPages(), problem }
  saveProjectDocuments(DIARY_PROJECT, [...others, ...written])
  publish({ type: 'cambiato' })
  return { pages: allPages() }
}

/** What the window reads: nothing while the chats are locked, and it says when the file cannot be opened. */
function answer(): DiaryAnswer {
  const words = computerTexts()
  if (isLocked()) return { pages: [], problem: words.projectDocuments.locked }
  if (documentsUnreadable(DIARY_PROJECT)) return { pages: [], problem: words.diary.unreadable }
  return { pages: allPages() }
}

/**
 * Adds something to a page.
 *
 * @param value - what was said, not trusted
 * @param begun - the day it was begun, not trusted: only today and yesterday count
 * @param now - the current moment
 * @returns the pages, or why nothing was written
 */
export function addToDiary(value: unknown, begun: unknown, now = new Date()): DiaryAnswer {
  const [text, day] = [pageText(value), pageDay(begun, now)]
  return text ? keep(withAdded(allPages(), day, text), day) : answer()
}

/**
 * Writes a page again, or takes it away.
 *
 * @param dayValue - which one, not trusted
 * @param value - its new text, not trusted; empty takes it away
 * @returns the pages, or why nothing was written
 */
export function changeDiary(dayValue: unknown, value: unknown): DiaryAnswer {
  const day = realDay(dayValue)
  // ! Only a page that is there: a wrong day must not make a new one.
  return day && wroteOn(day) ? keep(withChanged(allPages(), day, pageText(value)), day) : answer()
}

/** Deletes the pages with their project. ! Only once the project is gone: while it is there nothing is touched. */
export function forgetDiary(): void {
  if (isLocked() || getSettings().quaderni.some(({ id }) => id === DIARY_PROJECT)) return
  saveProjectDocuments(DIARY_PROJECT, [])
}

/** Who answers «Metti in ordine»; what to do is in the request itself, the same as the dictation of the chat. */
const TIDY_SYSTEM = 'Sistemi testi dettati a voce, senza cambiarne il senso.'

/**
 * Puts what was told in order. ! Asked here and not with `chiedi`, which would leave the words of the diary in a chat, and
 * the chats reach the phone. ! Only a model that stays on this computer.
 *
 * @param value - what was told, not trusted
 * @returns the text to show next to it, or why there is none; nothing is written
 */
async function tidyTold(value: unknown): Promise<DiaryTidyAnswer> {
  const text = pageText(value)
  if (!canTidy(text)) return { ok: false, reason: 'failed' }
  const settings = getSettings()
  if (await externalDestination(settings.defaultModel)) return { ok: false, reason: 'online' }
  if (replyInProgress()) return { ok: false, reason: 'busy' }
  const signal = AbortSignal.timeout(DIARY_TIDY_TIMEOUT_MS)
  const raw = await askOnce(settings, settings.defaultModel, TIDY_SYSTEM, tidyPrompt(text), signal).catch(() => '')
  const tidied = pageText(tidyResult(raw))
  return tidied ? { ok: true, text: tidied } : { ok: false, reason: 'failed' }
}

ipcMain.handle('diary:read', () => answer())
ipcMain.handle('diary:add', (_event, value: unknown, day: unknown) => addToDiary(value, day))
ipcMain.handle('diary:change', (_event, day: unknown, value: unknown) => changeDiary(day, value))
ipcMain.handle('diary:tidy', (_event, value: unknown) => tidyTold(value))
ipcMain.handle('diary:forget', () => forgetDiary())

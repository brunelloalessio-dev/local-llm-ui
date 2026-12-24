// The diary on disk: one document for each year in a project of its own, made the first time a page is kept. The audio is
// never written: only the words come here. ! Only the window asks (IPC), never `operations.ts`.
import { randomUUID } from 'crypto'
import { ipcMain } from 'electron'
import { localDay } from '../shared/dayKey'
import {
  DIARY_PROJECT,
  diaryText,
  pagesIn,
  pageText,
  withAdded,
  withChanged,
  type DiaryAnswer,
  type DiaryPage
} from '../shared/diary'
import { MAX_PROJECTS, PROJECT_DOCUMENTS_MAX } from '../shared/limits'
import { newDocumentName } from '../shared/projectDocuments'
import { realDay } from '../shared/validate'
import { publish } from './eventStream'
import { computerTexts } from './language'
import { projectDocuments, saveProjectDocuments } from './projectDocuments'
import { isLocked } from './storage/dataKey'
import { getSettings, updateSettings } from './store'

/** @returns every page, the latest first */
const allPages = (): DiaryPage[] =>
  projectDocuments(DIARY_PROJECT)
    .flatMap(({ text }) => pagesIn(text))
    .sort((a, b) => b.day.localeCompare(a.day))

/** Whether something was written on a day, to know if the evening notice is needed. */
export const wroteOn = (day: string): boolean => allPages().some((page) => page.day === day)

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
 * Writes the year a page belongs to. ! The other documents someone may have put in the project stay as they are.
 *
 * @param pages - every page, after the change
 * @param day - the day that changed
 * @returns the pages, or why nothing was written
 */
function keep(pages: DiaryPage[], day: string): DiaryAnswer {
  const words = computerTexts()
  if (isLocked()) return { pages: [], problem: words.projectDocuments.locked }
  const problem = readyProject()
  if (problem) return { pages: allPages(), problem }
  const year = day.slice(0, 4)
  const documents = projectDocuments(DIARY_PROJECT)
  const known = documents.find(({ text }) => pagesIn(text).some((page) => page.day.startsWith(`${year}-`)))
  if (!known && documents.length >= PROJECT_DOCUMENTS_MAX)
    return { pages: allPages(), problem: words.projectDocuments.full(PROJECT_DOCUMENTS_MAX) }
  const text = diaryText(
    pages.filter((page) => page.day.startsWith(`${year}-`)),
    words.week.deadlines.locale
  )
  const document = {
    id: known?.id ?? randomUUID(),
    name:
      known?.name ??
      newDocumentName(
        `${words.diary.title} ${year}`,
        documents.map(({ name }) => name)
      ),
    text,
    addedAt: known?.addedAt ?? Date.now()
  }
  const others = documents.filter((one) => one !== known)
  saveProjectDocuments(DIARY_PROJECT, text ? [...others, document] : others)
  publish({ type: 'cambiato' })
  return { pages: allPages() }
}

/** What the window reads: nothing while the chats are locked. */
const answer = (): DiaryAnswer =>
  isLocked() ? { pages: [], problem: computerTexts().projectDocuments.locked } : { pages: allPages() }

ipcMain.handle('diary:read', () => answer())
ipcMain.handle('diary:add', (_event, value: unknown) => {
  const [text, today] = [pageText(value), localDay()]
  return text ? keep(withAdded(allPages(), today, text), today) : answer()
})
ipcMain.handle('diary:change', (_event, dayValue: unknown, value: unknown) => {
  const day = realDay(dayValue)
  // ! Only a page that is there: a wrong day must not make a new one.
  return day && wroteOn(day) ? keep(withChanged(allPages(), day, pageText(value)), day) : answer()
})

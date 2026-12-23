// The review of a book kept in a project, a chapter a day: reading a chapter with the model, and putting its cards in a
// chat of the project, where «Carte di oggi» finds them.
// ! Only the window asks (IPC), never `operations.ts`: what a document says stays in the window. The cards reach the
// ! chats, and so the phone, only with the click on their button, and the sheet says so.
import { ipcMain, type WebContents } from 'electron'
import { chaptersOf, type Chapter } from '../shared/bookChapters'
import {
  chapterKey,
  joinedReview,
  REVIEW_SCHEMA,
  reviewPart,
  reviewSystem,
  type BookReviewData,
  type ChapterReview,
  type ReviewProblem
} from '../shared/bookReview'
import { localDay } from '../shared/dayKey'
import { documentBudget, partSize, splitIntoParts } from '../shared/documentParts'
import { DOCUMENT_NAME_MAX, REVIEW_PARTS_MAX, REVIEW_TIMEOUT_MS } from '../shared/limits'
import { projectModel } from '../shared/notebooks'
import type { ProjectDocument } from '../shared/projectDocuments'
import type { Conversation } from '../shared/types'
import { isText, oneLine } from '../shared/validate'
import { replyInProgress } from './chat'
import { externalDestination } from './computerFiles'
import { publish } from './eventStream'
import { computerTexts } from './language'
import { askOnce } from './ollama'
import { projectDocuments, saveProjectDocuments } from './projectDocuments'
import { knownProject } from './projectPhotos'
import { isLocked } from './storage/dataKey'
import { createConversation, getConversation, getSettings, saveConversation } from './store'

/** The chapter being read: one at a time, and stopped when the sheet closes. */
let reading: AbortController | null = null

/** A book of a project, found again at every step: the project, the document and its chapters. */
type Book = { projectId: string; document: ProjectDocument; chapters: Chapter[] }

/** The book the window names, or null when it is not there. The values are not trusted. */
function bookOf(projectIdValue: unknown, nameValue: unknown): Book | null {
  const projectId = knownProject(projectIdValue)
  const name = oneLine(nameValue, DOCUMENT_NAME_MAX)
  const document = projectId && !isLocked() && projectDocuments(projectId).find((doc) => doc.name === name)
  return document ? { projectId, document, chapters: chaptersOf(document) } : null
}

/** What the window sees of a book: its chapters, each with what is known of it. */
function dataOf(book: Book | null): BookReviewData {
  if (!book) return { chapters: [], book: false }
  const known = new Map(book.document.reviews?.map((review) => [review.chapter, review]))
  return {
    chapters: book.chapters.map((chapter) => {
      const key = chapterKey(chapter)
      const review = known.get(key)
      return { key, title: chapter.title, from: chapter.from, ...(review && { review }) }
    }),
    book: /\.epub$/i.test(book.document.name)
  }
}

/**
 * Keeps something about a book beside its text.
 *
 * @param book - as it was found before waiting
 * @param change - what to keep, from the document as it is now
 * @returns false when the document is gone, or was replaced by a new version
 */
function keep({ projectId, document }: Book, change: (now: ProjectDocument) => Partial<ProjectDocument>): boolean {
  // ! Looked at again after the wait.
  if (isLocked()) return false
  const all = projectDocuments(projectId)
  if (!all.some((doc) => doc.id === document.id && doc.text === document.text)) return false
  saveProjectDocuments(
    projectId,
    all.map((doc) => (doc.id === document.id ? { ...doc, ...change(doc) } : doc))
  )
  return true
}

/** Puts a review in the place of the one of the same chapter. */
const withReview = (doc: ProjectDocument, review: ChapterReview): Partial<ProjectDocument> => ({
  reviews: [...(doc.reviews ?? []).filter(({ chapter }) => chapter !== review.chapter), review]
})

/** Reads a chapter with the model, a part at a time. @returns what stands on its text, or why there is nothing */
async function readChapter(
  chapter: Chapter,
  model: string,
  sender: WebContents,
  signal: AbortSignal
): Promise<Omit<ChapterReview, 'chapter'> | ReviewProblem> {
  const settings = getSettings()
  const all = splitIntoParts(chapter.text, partSize(documentBudget(settings.numCtx)))
  const parts = all.slice(0, REVIEW_PARTS_MAX)
  const found: Pick<ChapterReview, 'lines' | 'links' | 'cards'>[] = []
  for (const [index, part] of parts.entries()) {
    if (!sender.isDestroyed()) sender.send('review:part', index + 1, parts.length)
    const raw = await askOnce(
      settings,
      model,
      reviewSystem(parts.length),
      part,
      AbortSignal.any([signal, AbortSignal.timeout(REVIEW_TIMEOUT_MS)]),
      REVIEW_SCHEMA
    ).catch(() => '')
    if (signal.aborted) return 'stopped'
    // Nothing at all is a model that is off.
    if (!raw.trim()) return 'model'
    const read = reviewPart(raw, chapter.text)
    if (!read) return 'unread'
    found.push(read)
  }
  const review = joinedReview(found)
  return review ? { ...review, ...(all.length > parts.length && { partial: true as const }) } : 'unread'
}

/**
 * Has the model read a chapter, and keeps its review.
 *
 * ! Only a model on this computer, and never while an answer is being written: the model does one thing at a time.
 *
 * @returns why it was not read, or undefined
 */
async function prepare(book: Book | null, key: unknown, sender: WebContents): Promise<ReviewProblem | undefined> {
  const chapter = book?.chapters.find((one) => chapterKey(one) === key)
  if (!book || !chapter) return 'gone'
  if (reading || replyInProgress()) return 'busy'
  const mine = (reading = new AbortController())
  try {
    const model = projectModel(getSettings(), book.projectId)
    if (await externalDestination(model)) return 'online'
    const read = await readChapter(chapter, model, sender, mine.signal)
    if (isText(read)) return read
    const review = { chapter: chapterKey(chapter), ...read }
    return keep(book, (doc) => withReview(doc, review)) ? undefined : 'gone'
  } finally {
    reading = null
  }
}

/** The chat with the cards of a book, made the first time or when it was deleted. */
function chatOf({ projectId, document }: Book, title: string): Conversation {
  const known = document.reviewChat ? getConversation(document.reviewChat) : null
  if (known) return known
  const chat = createConversation({ attiva: false, quadernoId: projectId })
  chat.title = title
  chat.webSearch = false
  return chat
}

/**
 * Ends a chapter: its cards go to «Carte di oggi», or it is let go.
 *
 * @param book - the book
 * @param key - the chapter, not trusted
 * @param how - `cards` or `skip`
 * @returns why it was not done, or undefined
 */
function close(book: Book | null, key: unknown, how: unknown): ReviewProblem | undefined {
  const chapter = book?.chapters.find((one) => chapterKey(one) === key)
  if (!book || !chapter) return 'gone'
  const today = localDay(new Date())
  const known = book.document.reviews?.find((one) => one.chapter === key)
  const review: ChapterReview = known ?? { chapter: chapterKey(chapter), lines: [], links: [], cards: [] }
  if (how !== 'cards') return keep(book, (doc) => withReview(doc, { ...review, skipped: today })) ? undefined : 'gone'
  if (!review.cards.length) return 'gone'
  // A second click must not put the same cards twice.
  if (review.done) return undefined
  const words = computerTexts().bookReview
  const name = book.document.name.replace(/\.[a-z\d]+$/i, '')
  const chat = chatOf(book, words.chat(name))
  // ! Its two messages would land in the middle of the answer being written there.
  if (replyInProgress()?.conversationId === chat.id) return 'busy'
  const now = Date.now()
  const asked = words.asked(chapter.title)
  const said = words.cardsReady(review.cards.length, chapter.title)
  chat.messages.push(
    { id: crypto.randomUUID(), role: 'user', content: asked, at: now },
    { id: crypto.randomUUID(), role: 'assistant', content: said, at: now, studyCards: review.cards }
  )
  // ! The model of that chat reads that there are cards, not their words: it could be one that is online.
  chat.transcript.push({ role: 'user', content: asked }, { role: 'assistant', content: said })
  chat.updatedAt = now
  saveConversation(chat)
  const { skipped: _skipped, ...rest } = review
  const kept = keep(book, (doc) => ({ ...withReview(doc, { ...rest, done: today }), reviewChat: chat.id }))
  publish({ type: 'cambiato' })
  return kept ? undefined : 'gone'
}

/** The book as it is now, with what went wrong. */
const answer = (projectId: unknown, name: unknown, problem?: ReviewProblem) => ({
  ...dataOf(bookOf(projectId, name)),
  ...(problem && { problem })
})

ipcMain.handle('review:read', (_event, projectId: unknown, name: unknown) => answer(projectId, name))
ipcMain.handle('review:prepare', async (event, projectId: unknown, name: unknown, chapter: unknown) =>
  answer(projectId, name, await prepare(bookOf(projectId, name), chapter, event.sender))
)
ipcMain.handle('review:close', (_event, projectId: unknown, name: unknown, chapter: unknown, how: unknown) =>
  answer(projectId, name, close(bookOf(projectId, name), chapter, how))
)
ipcMain.on('review:stop', () => reading?.abort())

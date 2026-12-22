// Photos of a sheet of paper, taken with the phone, that become a document of a project. Vision reads them on the
// Mac and only the text is kept, like for every other document. On Windows there is no reader, and the answer says so.
// ! Another device may only add: it cannot name a file, replace a document or remove one.
import { randomUUID } from 'crypto'
import { OCR_BATCH, PROJECT_DOCUMENT_CHARS, PROJECT_DOCUMENTS_MAX } from '../shared/limits'
import { newDocumentName, photoDocumentName, photoDocumentText } from '../shared/projectDocuments'
import { boundedText } from '../shared/validate'
import { computerTexts } from './language'
import { projectDocuments, saveProjectDocuments } from './projectDocuments'
import { isLocked } from './storage/dataKey'
import { getSettings } from './store'
import { readImageText } from './visionText'

/** Whether some photos are being read: one request at a time, so that a device cannot start many readers. */
let reading = false

/**
 * The project, if it exists.
 *
 * @param value - the id received
 * @returns the id, or an empty string
 */
export function knownProject(value: unknown): string {
  const id = boundedText(value, 80)
  return id && getSettings().quaderni.some((project) => project.id === id) ? id : ''
}

/**
 * Reads the photos of one sheet and adds their text to a project as a new document, one page per photo.
 *
 * @param projectIdValue - the project, as received
 * @param photos - the pictures, as received: up to `OCR_BATCH` `data:image/jpeg` URLs
 * @param read - the reader; null from it when this computer has none (Windows) or a picture is not one
 * @returns the name it got, or why nothing was added
 */
export async function addProjectPhotos(
  projectIdValue: unknown,
  photos: unknown,
  read: (images: unknown) => Promise<string[] | null> = readImageText
): Promise<{ ok: boolean; errore?: string; name?: string }> {
  const texts = computerTexts().projectDocuments
  const projectId = knownProject(projectIdValue)
  if (!projectId || !Array.isArray(photos) || !photos.length) return { ok: false }
  if (photos.length > OCR_BATCH) return { ok: false, errore: texts.photosTooMany(OCR_BATCH) }
  if (isLocked()) return { ok: false, errore: texts.locked }
  if (reading) return { ok: false, errore: texts.photosBusy }
  reading = true
  let pages: string[] | null
  try {
    pages = await read(photos)
  } finally {
    reading = false
  }
  // On a Mac the reader is there: it ran out of time, or the picture is broken.
  if (!pages) return { ok: false, errore: process.platform === 'darwin' ? texts.photosUnread : texts.photosNotHere }
  const text = photoDocumentText(pages).slice(0, PROJECT_DOCUMENT_CHARS)
  if (!text) return { ok: false, errore: texts.photosNoText }
  // Looked at again after the wait: the project may be gone, the chats locked, or another document added.
  if (isLocked()) return { ok: false, errore: texts.locked }
  if (!knownProject(projectId)) return { ok: false }
  const documents = projectDocuments(projectId)
  if (documents.length >= PROJECT_DOCUMENTS_MAX) return { ok: false, errore: texts.full(PROJECT_DOCUMENTS_MAX) }
  const now = new Date()
  const name = newDocumentName(
    photoDocumentName(text, texts.photoLabel(now)),
    documents.map((doc) => doc.name)
  )
  saveProjectDocuments(projectId, [...documents, { id: randomUUID(), name, text, addedAt: now.getTime() }])
  return { ok: true, name }
}

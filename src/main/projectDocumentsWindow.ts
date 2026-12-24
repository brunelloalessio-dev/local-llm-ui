// Adding and removing the documents of a project: only from the computer's window, because it opens
// the file dialog and reads files of this computer.
// ! Not in `operations.ts`: no other device can make Fioca read a file. The phone sees the list, and adds the text
// ! of a photo it took (`projectPhotos.ts`).
import { findAll } from '../shared/findText'
import { randomUUID } from 'crypto'
import { app, BrowserWindow, dialog, ipcMain, type WebContents } from 'electron'
import { readFile } from 'fs/promises'
import { basename, join } from 'path'
import {
  DOCUMENT_NAME_MAX,
  DOCUMENT_PLACE_MAX,
  PROJECT_DOCUMENT_CHARS,
  PROJECT_DOCUMENTS_MAX,
  PROJECT_PDF_PAGES_MAX,
  SEMANTIC_QUERY_MAX
} from '../shared/limits'
import { findInDocuments } from '../shared/documentFind'
import { pickFolderFiles } from '../shared/folderPick'
import { searchDocuments, type DocumentHit, type ProjectDocument } from '../shared/projectDocuments'
import { oneLine } from '../shared/validate'
import { publish } from './eventStream'
import { getSettings } from './store'
import { readOneFile } from './folderRead'
import { walkFolder } from './projectDocumentFolder'
import { computerTexts } from './language'
import { askPdfPassword } from './pdfPassword'
import { pdfChapters } from './pdfText'
import { textOfAddedFile } from './projectDocumentText'
import { documentIndex, projectDocuments, saveProjectDocuments } from './projectDocuments'
import { knownProject } from './projectPhotos'
import { readScannedPdf } from './scannedPdfText'
import { isLocked } from './storage/dataKey'

/** The kinds of file the dialog offers: those Fioca reads to text. */
const EXTENSIONS = ['pdf', 'docx', 'xlsx', 'epub', 'doc', 'xls', 'txt', 'md', 'csv', 'xml', 'p7m']

/** What the window gets back: the lines to show for the files that were cut or left out, and for a folder the line on top. */
type AddResult = { ok: boolean; notes: string[]; summary?: string }

/** A file to read: where it is, and the name it gets among the documents. */
type Picked = { path: string; name: string }

/**
 * Reads the files picked and adds their text to the project. A file with the same name replaces
 * the one already there, so a new version of a contract does not stand next to the old one.
 *
 * @param projectId - the project
 * @param window - where to ask for the password of a locked PDF
 * @param picked - the files, with the name each one gets
 * @param onProgress - told after each file is read, with how many are done
 * @returns the lines about the files that were cut or left out, and how many were stored
 */
async function addFiles(
  projectId: string,
  window: WebContents,
  picked: Picked[],
  onProgress?: (done: number) => void
): Promise<AddResult & { stored: number }> {
  const { projectDocuments: texts, pdfPassword } = computerTexts()
  const notes: string[] = []
  // Every file is read first; the list is taken only afterwards, with no wait before saving, so a
  // document removed meanwhile does not come back.
  const read: ProjectDocument[] = []
  for (const [index, { path, name }] of picked.entries()) {
    onProgress?.(index)
    // A PDF that already has text keeps it. One with none is read from the pictures, on the Mac;
    // on Windows `readScannedPdf` does nothing and the file is refused, as before.
    let left = false
    const extracted = await readOneFile(
      path,
      async (wrong) => {
        const password = await askPdfPassword(window, name, wrong)
        left = password === null
        return password
      },
      PROJECT_PDF_PAGES_MAX
    )
    const text = await textOfAddedFile(name, extracted, readScannedPdf, path)
    if (text === 'error') notes.push(left ? pdfPassword.leftOut(name) : texts.unreadable(name))
    else if (!text.trim()) notes.push(texts.noText(name))
    else {
      if (text.length > PROJECT_DOCUMENT_CHARS) notes.push(texts.tooLong(name))
      const outline = /\.pdf$/i.test(name) ? await pdfChapters(await readFile(path)).catch(() => []) : []
      read.push({
        id: randomUUID(),
        name,
        text: text.slice(0, PROJECT_DOCUMENT_CHARS),
        addedAt: Date.now(),
        ...(outline.length && { outline })
      })
    }
  }
  onProgress?.(picked.length)
  if (isLocked()) return { ok: false, notes: [texts.locked], stored: 0 }
  const documents = [...projectDocuments(projectId)]
  let stored = 0
  let full = false
  for (const doc of read) {
    const at = documents.findIndex((item) => item.name === doc.name)
    if (at >= 0) {
      const { id, place } = documents[at]
      documents[at] = { ...doc, id, ...(place && { place }) }
      stored += 1
    } else if (documents.length < PROJECT_DOCUMENTS_MAX) {
      documents.push(doc)
      stored += 1
    } else if (!full) {
      // A later file that only replaces a document still fits: the loop goes on, the note is said once.
      full = true
      notes.push(texts.full(PROJECT_DOCUMENTS_MAX))
    }
  }
  saveProjectDocuments(projectId, documents)
  return { ok: true, notes, stored }
}

ipcMain.handle('project-docs:add', async (event, projectIdValue: unknown): Promise<AddResult> => {
  const texts = computerTexts().projectDocuments
  const projectId = knownProject(projectIdValue)
  if (!projectId) return { ok: false, notes: [] }
  if (isLocked()) return { ok: false, notes: [texts.locked] }
  const win = BrowserWindow.fromWebContents(event.sender)
  const options = {
    title: texts.pickTitle,
    properties: ['openFile', 'multiSelections'] as ('openFile' | 'multiSelections')[],
    filters: [{ name: texts.pickFilter, extensions: EXTENSIONS }],
    defaultPath: app.getPath('documents')
  }
  const picked = win ? await dialog.showOpenDialog(win, options) : await dialog.showOpenDialog(options)
  if (picked.canceled || !picked.filePaths.length) return { ok: false, notes: [] }
  const result = await addFiles(
    projectId,
    event.sender,
    picked.filePaths.map((path) => ({ path, name: basename(path) }))
  )
  publish({ type: 'cambiato' })
  return { ok: result.ok, notes: result.notes }
})

/**
 * Adds the files of a folder, subfolders included. Takes the kinds Fioca reads, up to the room left in the
 * project, and says what stayed out and why. A file in a subfolder is named with its path, so two `contract.pdf`
 * in different folders are two documents.
 */
ipcMain.handle('project-docs:add-folder', async (event, projectIdValue: unknown): Promise<AddResult> => {
  const texts = computerTexts().projectDocuments
  const projectId = knownProject(projectIdValue)
  if (!projectId) return { ok: false, notes: [] }
  if (isLocked()) return { ok: false, notes: [texts.locked] }
  const win = BrowserWindow.fromWebContents(event.sender)
  const options = {
    title: texts.pickFolderTitle,
    properties: ['openDirectory'] as 'openDirectory'[],
    defaultPath: app.getPath('documents')
  }
  const chosen = win ? await dialog.showOpenDialog(win, options) : await dialog.showOpenDialog(options)
  if (chosen.canceled || !chosen.filePaths[0]) return { ok: false, notes: [] }
  const root = chosen.filePaths[0]
  const found = walkFolder(root)
  // A file with the name of a document already there replaces it and takes no new place.
  const names = new Set(projectDocuments(projectId).map((doc) => doc.name))
  const replacing = found.filter((file) => names.has(file.rel.slice(0, DOCUMENT_NAME_MAX))).length
  const room = PROJECT_DOCUMENTS_MAX - names.size + replacing
  const pick = pickFolderFiles(found, EXTENSIONS, room)
  const total = pick.take.length
  event.sender.send('project-docs:progress', 0, total)
  const result = await addFiles(
    projectId,
    event.sender,
    pick.take.map((file) => ({ path: join(root, ...file.rel.split('/')), name: file.rel.slice(0, DOCUMENT_NAME_MAX) })),
    (done) => event.sender.send('project-docs:progress', done, total)
  )
  publish({ type: 'cambiato' })
  if (!result.ok) return { ok: false, notes: result.notes }
  const left = [
    ...pick.tooBig.map(texts.tooBig),
    ...pick.noRoom.map(texts.noRoom),
    ...(pick.otherKinds ? [texts.otherKinds(pick.otherKinds)] : [])
  ]
  const skipped = pick.tooBig.length + pick.noRoom.length + pick.otherKinds
  return { ok: true, summary: texts.folderDone(result.stored, skipped), notes: [...left, ...result.notes] }
})

/**
 * The pieces of a project's documents that match the words. Empty when the project is unknown,
 * the words are missing, or the chats are locked.
 * ! Only the window asks: the pieces never travel on the home network.
 *
 * @param projectIdValue - the project the window sent
 * @param queryValue - the words
 * @returns the pieces, with the document name and the page
 */
function searchInProject(projectIdValue: unknown, queryValue: unknown): DocumentHit[] {
  const projectId = knownProject(projectIdValue)
  const query = oneLine(queryValue, SEMANTIC_QUERY_MAX)
  if (!projectId || !query || isLocked()) return []
  // A document is found by where its paper is, too.
  const placed = projectDocuments(projectId)
    .filter(({ place }) => place && findAll(place, query, 1).length)
    .map(({ name, place }) => ({ name, page: null, text: computerTexts().projectDocuments.kept(place as string) }))
  return [...placed, ...searchDocuments(documentIndex(projectId), query)]
}

ipcMain.handle('project-docs:search', (_event, projectIdValue: unknown, queryValue: unknown) =>
  searchInProject(projectIdValue, queryValue)
)

// ! Only the window: every document of every project, read here and never sent on the home network.
ipcMain.handle('project-docs:find', (_event, queryValue: unknown) => {
  const query = oneLine(queryValue, SEMANTIC_QUERY_MAX)
  if (!query || isLocked()) return []
  const projects = getSettings().quaderni.map(({ id }) => ({ id, documents: projectDocuments(id) }))
  return findInDocuments(projects, query)
})

/**
 * The whole text of one document, for the viewer a citation opens. Null when the project or the
 * document is unknown, or the chats are locked.
 * ! Only the window asks: the text never travels on the home network.
 *
 * @param projectIdValue - the project the window sent
 * @param nameValue - the name of the document, as the search step saved it
 * @returns the text, with its «[pagina N]» marks
 */
function readInProject(projectIdValue: unknown, nameValue: unknown): string | null {
  const projectId = knownProject(projectIdValue)
  const name = oneLine(nameValue, DOCUMENT_NAME_MAX)
  if (!projectId || !name || isLocked()) return null
  return projectDocuments(projectId).find((doc) => doc.name === name)?.text ?? null
}

ipcMain.handle('project-docs:read', (_event, projectIdValue: unknown, nameValue: unknown) =>
  readInProject(projectIdValue, nameValue)
)

ipcMain.handle(
  'project-docs:place',
  (_event, projectIdValue: unknown, documentId: unknown, placeValue: unknown): boolean => {
    const projectId = knownProject(projectIdValue)
    if (!projectId || isLocked()) return false
    const documents = projectDocuments(projectId)
    if (!documents.some((doc) => doc.id === documentId)) return false
    const place = oneLine(placeValue, DOCUMENT_PLACE_MAX)
    saveProjectDocuments(
      projectId,
      documents.map((doc) => (doc.id === documentId ? { ...doc, place: place || undefined } : doc))
    )
    publish({ type: 'cambiato' })
    return true
  }
)

ipcMain.handle('project-docs:remove', (_event, projectIdValue: unknown, documentId: unknown): boolean => {
  const projectId = knownProject(projectIdValue)
  if (!projectId || isLocked()) return false
  const documents = projectDocuments(projectId)
  const kept = documents.filter((doc) => doc.id !== documentId)
  if (kept.length === documents.length) return false
  saveProjectDocuments(projectId, kept)
  publish({ type: 'cambiato' })
  return true
})

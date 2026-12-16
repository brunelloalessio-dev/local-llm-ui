// Adding and removing the documents of a project: only from the computer's window, because it opens
// the file dialog and reads files of this computer.
// ! Not in `operations.ts`: no other device can make Fioca read a file. The phone only sees the list.
import { randomUUID } from 'crypto'
import { app, BrowserWindow, dialog, ipcMain } from 'electron'
import { basename } from 'path'
import { PROJECT_DOCUMENT_CHARS, PROJECT_DOCUMENTS_MAX, SEMANTIC_QUERY_MAX } from '../shared/limits'
import { searchDocuments, type DocumentHit, type ProjectDocument } from '../shared/projectDocuments'
import { boundedText, oneLine } from '../shared/validate'
import { publish } from './eventStream'
import { readOneFile } from './folderRead'
import { computerTexts } from './language'
import { textOfAddedFile } from './projectDocumentText'
import { documentIndex, projectDocuments, saveProjectDocuments } from './projectDocuments'
import { readScannedPdf } from './scannedPdfText'
import { isLocked } from './storage/dataKey'
import { getSettings } from './store'

/** The kinds of file the dialog offers: those Fioca reads to text. */
const EXTENSIONS = ['pdf', 'docx', 'xlsx', 'doc', 'xls', 'txt', 'md', 'csv', 'xml', 'p7m']

/** What the window gets back: the lines to show for the files that were cut or left out. */
type AddResult = { ok: boolean; notes: string[] }

/**
 * The project, if it exists.
 *
 * @param value - the id the window sent
 * @returns the id, or an empty string
 */
function knownProject(value: unknown): string {
  const id = boundedText(value, 80)
  return id && getSettings().quaderni.some((project) => project.id === id) ? id : ''
}

/**
 * Reads the files picked and adds their text to the project. A file with the same name replaces
 * the one already there, so a new version of a contract does not stand next to the old one.
 *
 * @param projectId - the project
 * @param paths - the files picked in the dialog
 * @returns the lines about the files that were cut or left out
 */
async function addFiles(projectId: string, paths: string[]): Promise<AddResult> {
  const texts = computerTexts().projectDocuments
  const notes: string[] = []
  // Every file is read first; the list is taken only afterwards, with no wait before saving, so a
  // document removed meanwhile does not come back.
  const read: ProjectDocument[] = []
  for (const path of paths) {
    const name = basename(path)
    // A PDF that already has text keeps it. One with none is read from the pictures, on the Mac;
    // on Windows `readScannedPdf` does nothing and the file is refused, as before.
    const text = await textOfAddedFile(name, await readOneFile(path), readScannedPdf, path)
    if (text === 'error') notes.push(texts.unreadable(name))
    else if (!text.trim()) notes.push(texts.noText(name))
    else {
      if (text.length > PROJECT_DOCUMENT_CHARS) notes.push(texts.tooLong(name))
      read.push({ id: randomUUID(), name, text: text.slice(0, PROJECT_DOCUMENT_CHARS), addedAt: Date.now() })
    }
  }
  if (isLocked()) return { ok: false, notes: [texts.locked] }
  const documents = [...projectDocuments(projectId)]
  for (const doc of read) {
    const at = documents.findIndex((item) => item.name === doc.name)
    if (at >= 0) documents[at] = { ...doc, id: documents[at].id }
    else if (documents.length < PROJECT_DOCUMENTS_MAX) documents.push(doc)
    else {
      notes.push(texts.full(PROJECT_DOCUMENTS_MAX))
      break
    }
  }
  saveProjectDocuments(projectId, documents)
  return { ok: true, notes }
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
  const result = await addFiles(projectId, picked.filePaths)
  publish({ type: 'cambiato' })
  return result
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
  return searchDocuments(documentIndex(projectId), query)
}

ipcMain.handle('project-docs:search', (_event, projectIdValue: unknown, queryValue: unknown) =>
  searchInProject(projectIdValue, queryValue)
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

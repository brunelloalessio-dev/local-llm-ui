// Adding and removing the documents of a project: only from the computer's window, because it opens
// the file dialog and reads files of this computer.
// ! Not in `operations.ts`: no other device can make Fioca read a file. The phone only sees the list.
import { randomUUID } from 'crypto'
import { app, BrowserWindow, dialog, ipcMain } from 'electron'
import { basename } from 'path'
import { PROJECT_DOCUMENT_CHARS, PROJECT_DOCUMENTS_MAX } from '../shared/limits'
import type { ProjectDocument } from '../shared/projectDocuments'
import { boundedText } from '../shared/validate'
import { publish } from './eventStream'
import { readOneFile } from './folderRead'
import { computerTexts } from './language'
import { projectDocuments, saveProjectDocuments } from './projectDocuments'
import { isLocked } from './storage/dataKey'
import { getSettings } from './store'

/** The kinds of file the dialog offers: those Fioca reads to text. */
const EXTENSIONS = ['pdf', 'docx', 'xlsx', 'txt', 'md', 'csv']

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
  const documents = [...projectDocuments(projectId)]
  const notes: string[] = []
  for (const path of paths) {
    const name = basename(path)
    const at = documents.findIndex((doc) => doc.name === name)
    if (at < 0 && documents.length >= PROJECT_DOCUMENTS_MAX) {
      notes.push(texts.full(PROJECT_DOCUMENTS_MAX))
      break
    }
    const text = await readOneFile(path)
    if (text === 'error') {
      notes.push(texts.unreadable(name))
      continue
    }
    if (!text.trim()) {
      notes.push(texts.noText(name))
      continue
    }
    if (text.length > PROJECT_DOCUMENT_CHARS) notes.push(texts.tooLong(name))
    const doc: ProjectDocument = {
      id: at < 0 ? randomUUID() : documents[at].id,
      name,
      text: text.slice(0, PROJECT_DOCUMENT_CHARS),
      addedAt: Date.now()
    }
    if (at < 0) documents.push(doc)
    else documents[at] = doc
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

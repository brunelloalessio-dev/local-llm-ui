// The fixed documents of the projects, on disk: one file per project next to the chats, with only the
// text of each document. ! Not in dati.json, so not in any copy: it is rewritten at every message and
// thirty contracts would weigh on each save. Encrypted like dati.json when encryption is on.
import { app } from 'electron'
import { createHash } from 'crypto'
import { existsSync, mkdirSync, readdirSync, readFileSync, renameSync, unlinkSync, writeFileSync } from 'fs'
import { replaceFile } from './storage/disk'
import { join } from 'path'
import {
  buildDocumentIndex,
  documentInfos,
  readProjectDocuments,
  type DocumentIndex,
  type ProjectDocument,
  type ProjectDocumentInfo
} from '../shared/projectDocuments'
import { currentKey, fileText, isLocked } from './storage/dataKey'
import { openJson } from './storage/sealing'

/**
 * What is known of one project: its documents, their index once a search needed it, and whether its
 * file was there but could not be opened (another key, damaged).
 */
type Entry = { documents: ProjectDocument[]; index: DocumentIndex | null; broken?: boolean }

/** The projects read so far. */
const cache = new Map<string, Entry>()

/** @returns the folder of the documents, next to the chats (a test copy has its own) */
export const documentsFolder = (): string => join(app.getPath('userData'), 'project-documents')

/**
 * The file of a project. The id is hashed, so that no id can name a path.
 *
 * @param projectId - the project
 * @returns its path
 */
function fileOf(projectId: string): string {
  return join(documentsFolder(), `${createHash('sha256').update(projectId).digest('hex').slice(0, 32)}.json`)
}

/**
 * Reads a project from disk, or from memory after the first time.
 *
 * @param projectId - the project
 * @returns what is known of it; nothing while the chats wait for their phrase
 */
function entry(projectId: string): Entry {
  // ! Without the key nothing is read and nothing is remembered: the documents come back once the chats open.
  if (isLocked()) return { documents: [], index: null }
  const known = cache.get(projectId)
  if (known) return known
  let documents: ProjectDocument[] = []
  let broken = false
  try {
    const path = fileOf(projectId)
    if (existsSync(path)) {
      const opened = openJson(readFileSync(path, 'utf8'), currentKey())
      if (opened.ok) documents = readProjectDocuments(opened.value)
      else broken = true
    }
  } catch {
    broken = true
  }
  const fresh = { documents, index: null, broken }
  cache.set(projectId, fresh)
  return fresh
}

/**
 * The documents of a project.
 *
 * @param projectId - the project
 * @returns its documents, with their text
 */
export const projectDocuments = (projectId: string): ProjectDocument[] => entry(projectId).documents

/**
 * Whether the file of a project is there but could not be opened: its documents are missing, not none.
 *
 * @param projectId - the project
 * @returns true until something new is written, which sets that file aside
 */
export const documentsUnreadable = (projectId: string): boolean => Boolean(entry(projectId).broken)

/**
 * The index the search runs on, made the first time it is needed.
 *
 * @param projectId - the project
 * @returns the index of its documents
 */
export function documentIndex(projectId: string): DocumentIndex {
  const known = entry(projectId)
  known.index ??= buildDocumentIndex(known.documents)
  return known.index
}

/**
 * Writes the documents of a project through a temporary file; with none left the file goes.
 *
 * @param projectId - the project
 * @param documents - its new list
 * @throws if the chats are locked or the file cannot be written
 */
export function saveProjectDocuments(projectId: string, documents: ProjectDocument[]): void {
  if (isLocked()) throw new Error('Locked')
  const path = fileOf(projectId)
  // ! A file that could not be opened is set aside, never written over: it may come back with its key.
  if (cache.get(projectId)?.broken && existsSync(path)) renameSync(path, `${path}.broken-${Date.now()}`)
  if (!documents.length) {
    if (existsSync(path)) unlinkSync(path)
  } else {
    mkdirSync(documentsFolder(), { recursive: true })
    writeFileSync(`${path}.tmp`, fileText({ documents }))
    // Retried on Windows, where an indexer or an antivirus may hold the old file for a moment.
    replaceFile(`${path}.tmp`, path)
  }
  cache.set(projectId, { documents, index: null })
}

/**
 * The lists of every project, without the texts, for the screens.
 *
 * @param projectIds - the projects there are
 * @param withPlaces - whether to say where the papers are; false for another device
 * @returns the documents of each project that has some
 */
export function documentListsOf(projectIds: string[], withPlaces = true): Record<string, ProjectDocumentInfo[]> {
  const lists: Record<string, ProjectDocumentInfo[]> = {}
  for (const id of projectIds) {
    const documents = projectDocuments(id)
    if (documents.length) lists[id] = documentInfos(documents, withPlaces)
  }
  return lists
}

/**
 * Deletes the documents of the projects that no longer exist.
 *
 * @param projectIds - the projects there are
 */
export function dropDocumentsOfGoneProjects(projectIds: string[]): void {
  // ! Without the key the projects in memory may not be the real ones: nothing is deleted then.
  if (isLocked() || !projectIds.length) return
  const kept = new Set(projectIds.map((id) => fileOf(id)))
  let files: string[] = []
  try {
    files = readdirSync(documentsFolder()).filter((name) => name.endsWith('.json'))
  } catch {
    return
  }
  for (const name of files) {
    const path = join(documentsFolder(), name)
    if (kept.has(path)) continue
    try {
      unlinkSync(path)
    } catch {
      /* Tried again at the next save. */
    }
  }
  for (const id of cache.keys()) if (!projectIds.includes(id)) cache.delete(id)
}

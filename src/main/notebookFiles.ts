import { existsSync, mkdirSync, readFileSync, renameSync, unlinkSync, writeFileSync } from 'fs'
import { join } from 'path'
import { notebooksFolder } from './paths'
import type { Notebook } from '../shared/types'

/** Longest note read from a file. */
const NOTE_MAX = 20000

/** Project id to file name. */
type FileIndex = Record<string, string>

/**
 * A file-name version of a project name.
 *
 * @param name - the project name
 * @returns lowercase ASCII with dashes, `quaderno` if nothing is left
 * @example slug('Casa è mia') // 'casa-e-mia'
 */
function slug(name: string): string {
  const base = name
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40)
  return base || 'quaderno'
}

/**
 * The hidden index file.
 *
 * @returns its path
 */
function indexPath(): string {
  return join(notebooksFolder(), '.lume.json')
}

/**
 * Reads the index, dropping names that could point outside the folder.
 *
 * @returns the valid entries; empty if unreadable
 */
function readIndex(): FileIndex {
  try {
    const raw = JSON.parse(readFileSync(indexPath(), 'utf8')) as { file?: unknown }
    if (!raw.file || typeof raw.file !== 'object') return {}
    const out: FileIndex = {}
    for (const [id, name] of Object.entries(raw.file as Record<string, unknown>)) {
      if (typeof name !== 'string' || !name.endsWith('.md')) continue
      if (name.includes('/') || name.includes('\\') || name.includes('..')) continue
      out[id] = name
    }
    return out
  } catch {
    return {}
  }
}

/**
 * Chooses a distinct file name for every project.
 *
 * @param notebooks - the projects
 * @returns id to file name, numbering duplicates
 */
function fileNames(notebooks: Notebook[]): Map<string, string> {
  const assigned = new Map<string, string>()
  const taken = new Set<string>()
  for (const notebook of notebooks) {
    const base = `${slug(notebook.nome)}.md`
    let file = base
    let n = 2
    while (taken.has(file)) {
      file = `${base.slice(0, -3)}-${n}.md`
      n += 1
    }
    taken.add(file)
    assigned.set(notebook.id, file)
  }
  return assigned
}

/**
 * If the file exists, its note replaces the one in memory.
 *
 * @param notebooks - the projects
 * @returns them with the notes read from disk
 */
export function readNotesFromFiles(notebooks: Notebook[]): Notebook[] {
  const dir = notebooksFolder()
  if (!existsSync(dir)) return notebooks
  const index = readIndex()
  return notebooks.map((notebook) => {
    const name = index[notebook.id]
    if (!name) return notebook
    const path = join(dir, name)
    if (!existsSync(path)) return notebook
    try {
      // Windows Notepad ends lines with \r\n: the note stays the same on every computer.
      const note = readFileSync(path, 'utf8')
        .replace(/\u0000/g, '')
        .replace(/\r\n/g, '\n')
        .trim()
        .slice(0, NOTE_MAX)
      return note === notebook.nota ? notebook : { ...notebook, nota: note }
    } catch {
      return notebook
    }
  })
}

/**
 * Whether any project has no note file.
 *
 * @param notebooks - the projects
 * @returns true if one is missing
 */
export function someFileMissing(notebooks: Notebook[]): boolean {
  const dir = notebooksFolder()
  const index = readIndex()
  return notebooks.some((notebook) => {
    const name = index[notebook.id]
    return !name || !existsSync(join(dir, name))
  })
}

/**
 * Writes the files and removes those of projects that no longer exist.
 *
 * @param notebooks - the current projects
 * @throws if a file cannot be written
 */
export function writeNotebooks(notebooks: Notebook[]): void {
  const dir = notebooksFolder()
  mkdirSync(dir, { recursive: true })
  const index = readIndex()
  const assigned = fileNames(notebooks)
  for (const notebook of notebooks) {
    const file = assigned.get(notebook.id)
    if (!file) continue
    const previous = index[notebook.id]
    if (previous && previous !== file) {
      const from = join(dir, previous)
      const to = join(dir, file)
      if (existsSync(from) && !existsSync(to)) {
        try {
          renameSync(from, to)
        } catch {
          /* the content is written below under the new name */
        }
      }
    }
    const body = notebook.nota.trim()
    writeFileSync(join(dir, file), body ? `${body}\n` : '', 'utf8')
  }
  for (const [id, name] of Object.entries(index)) {
    if (assigned.has(id)) continue
    try {
      unlinkSync(join(dir, name))
    } catch {
      /* the file stays on disk */
    }
  }
  writeFileSync(indexPath(), `${JSON.stringify({ file: Object.fromEntries(assigned) }, null, 2)}\n`, 'utf8')
}

/**
 * The note file of a project.
 *
 * @param id - the project
 * @returns its path, or null if there is none
 */
export function notebookPath(id: string): string | null {
  const name = readIndex()[id]
  if (!name) return null
  const path = join(notebooksFolder(), name)
  return existsSync(path) ? path : null
}

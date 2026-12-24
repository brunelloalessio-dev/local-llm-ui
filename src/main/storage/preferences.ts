import { readNotesFromFiles, someFileMissing, notebookPath, writeNotebooks } from '../notebookFiles'
import { dropDocumentsOfGoneProjects } from '../projectDocuments'
import { DIARY_PROJECT } from '../../shared/diary'
import { baseNotebook } from '../../shared/notebooks'
import { noteTidyStarted } from '../../shared/noteTidy'
import type { Settings } from '../../shared/types'
import { acceptedPython, clampSettings } from './settings'
import { data } from './state'
import { persist } from './disk'
import { changeDigest } from './automations'

/**
 * Starts the monthly tidy clock when the base note first becomes long enough.
 *
 * @param previous - the settings before this change
 * @param next - the settings about to be saved; `noteTidyAt` may be written
 * @returns nothing
 */
function rememberTidyStart(previous: Settings, next: Settings): void {
  // A notebook from the network may omit `nota`: that is an empty note, not a failed save.
  const started = noteTidyStarted(
    baseNotebook(previous.quaderni)?.nota ?? '',
    baseNotebook(next.quaderni)?.nota ?? '',
    next.noteTidyAt,
    Date.now()
  )
  if (started !== undefined) next.noteTidyAt = started
}

/**
 * Applies a settings change: validates it, keeps projects, chats, digest and note files in
 * step, and saves.
 *
 * @param partial - only the fields to change
 * @param now - the current moment, for the digest
 * @returns the resulting settings
 */
export function updateSettings(partial: Partial<Settings>, now = new Date()): Settings {
  if (partial.quaderni === undefined) syncNotebooks()
  const checked =
    partial.pythonPath === undefined
      ? partial
      : { ...partial, pythonPath: acceptedPython(partial.pythonPath, data.settings.pythonPath) }
  const next: Settings = { ...data.settings, ...checked }
  if (typeof partial.nota === 'string' && partial.quaderni === undefined) {
    const id = partial.quadernoId || data.settings.quadernoId
    next.quaderni = next.quaderni.map((notebook) =>
      notebook.id === id ? { ...notebook, nota: partial.nota as string } : notebook
    )
  }
  rememberTidyStart(data.settings, next)
  const digestBefore = data.settings.digestOra
  data.settings = clampSettings(next)
  // Settings sends every field back: only a different value touches the automation.
  if (data.settings.digestOra !== digestBefore) changeDigest(data.settings.digestOra, now)
  for (const conversation of data.conversations) {
    // Chats of a deleted project stay, outside the folders.
    if (
      !conversation.quadernoId ||
      !data.settings.quaderni.some((notebook) => notebook.id === conversation.quadernoId)
    ) {
      conversation.quadernoId = baseNotebook(data.settings.quaderni).id
    }
  }
  try {
    writeNotebooks(data.settings.quaderni)
  } catch {
    /* the note stays in dati.json even if the file cannot be written */
  }
  // A deleted project takes its documents with it: the confirmation said so.
  // ! Not the diary: an old copy put back, or an old list from a phone, has no such project, and its pages cannot be told
  // ! again. Only deleting the project in the window takes them away (`diary:forget`).
  dropDocumentsOfGoneProjects([...data.settings.quaderni.map((notebook) => notebook.id), DIARY_PROJECT])
  persist()
  return data.settings
}

/**
 * Reads the Markdown note files again, creating the missing ones.
 *
 * @returns true if a note had changed and was saved; false also on error
 */
export function syncNotebooks(): boolean {
  try {
    const fromFiles = readNotesFromFiles(data.settings.quaderni)
    const before = JSON.stringify(data.settings.quaderni)
    const differ = JSON.stringify(fromFiles) !== before
    if (differ) {
      const next = { ...data.settings, quaderni: fromFiles }
      rememberTidyStart(data.settings, next)
      data.settings = clampSettings(next)
      writeNotebooks(data.settings.quaderni)
      persist()
      return true
    }
    if (someFileMissing(data.settings.quaderni)) writeNotebooks(data.settings.quaderni)
    return false
  } catch {
    return false
  }
}

/**
 * The note file of a project, refreshed before it is opened.
 *
 * @param id - the project
 * @returns its path, or null if there is no such project
 */
export function notebookFile(id: string): string | null {
  if (!data.settings.quaderni.some((notebook) => notebook.id === id)) return null
  syncNotebooks()
  return notebookPath(id)
}

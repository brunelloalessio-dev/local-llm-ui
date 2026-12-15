// «Cancella tutto di questa chat»: takes one chat out of the copies of the data that stay on disk.
import { existsSync, readdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'fs'
import { join } from 'path'
import { copyNames } from '../../shared/autoCopy'
import { isObject } from '../../shared/validate'
import { data } from './state'
import { copiesFolder } from './disk'
import { currentKey, fileText, isLocked } from './dataKey'
import { looksSealed, openJson } from './sealing'

/** How many copies were cleaned and how many could not be opened (made with another key, or damaged). */
export type EraseCopiesResult = { cleaned: number; skipped: number }

/** The copies kept next to the data: daily, before an update, before a restore. */
const LOCAL_COPY = /^(dati-\d{4}-\d{2}-\d{2}|prima-della-\d+\.\d+\.\d+|prima-di-rimettere-[\d-]+)\.json$/

/**
 * Removes a chat from the parsed content of a copy, whatever its shape: the chats of `dati.json` and of a
 * downloaded copy sit in `conversations`, and the bin of `dati.json` in `trash`.
 *
 * @param value - the parsed file
 * @param id - the chat to remove
 * @returns whether anything was removed
 */
function withoutChat(value: unknown, id: string): boolean {
  if (!isObject(value)) return false
  let changed = false
  if (Array.isArray(value.conversations)) {
    const kept = value.conversations.filter((chat) => !(isObject(chat) && chat.id === id))
    if (kept.length !== value.conversations.length) {
      value.conversations = kept
      changed = true
    }
  }
  if (Array.isArray(value.trash)) {
    const kept = value.trash.filter((entry) => !(isObject(entry) && isObject(entry.chat) && entry.chat.id === id))
    if (kept.length !== value.trash.length) {
      value.trash = kept
      changed = true
    }
  }
  if (changed && value.activeId === id) value.activeId = null
  return changed
}

/**
 * Cleans one copy file. It is rewritten through a temporary file, in the form it had: encrypted stays
 * encrypted, clear stays clear. A file this computer cannot open is left as it is.
 *
 * @param path - the copy
 * @param id - the chat to remove
 * @returns `cleaned`, `untouched` when the chat was not there, or `skipped` when it cannot be opened
 */
function cleanCopy(path: string, id: string): 'cleaned' | 'untouched' | 'skipped' {
  try {
    const raw = readFileSync(path, 'utf8')
    const opened = openJson(raw, currentKey())
    if (!opened.ok) return 'skipped'
    if (!withoutChat(opened.value, id)) return 'untouched'
    const text = looksSealed(raw)
      ? fileText(opened.value)
      : JSON.stringify(opened.value, null, raw.startsWith('{\n') ? 2 : undefined)
    writeFileSync(`${path}.tmp`, text, 'utf8')
    renameSync(`${path}.tmp`, path)
    return 'cleaned'
  } catch {
    // A rename that failed leaves the cleaned text beside the copy: it must not stay there.
    rmSync(`${path}.tmp`, { force: true })
    return 'skipped'
  }
}

/**
 * Takes a chat out of every copy this computer keeps: the daily ones and those made before an update or
 * a restore, and the weekly ones in the chosen folder (iCloud Drive included, when it is that folder).
 * ! A copy made while encryption was on or off with another key cannot be opened: it is counted as skipped,
 * ! never rewritten blind. Copies handed out by hand («Scarica una copia») are not ours to find.
 *
 * @param id - the chat that was erased
 * @returns how many copies were cleaned and how many could not be opened
 */
export function eraseFromCopies(id: string): EraseCopiesResult {
  const result: EraseCopiesResult = { cleaned: 0, skipped: 0 }
  // ! With the chats waiting for their phrase nothing can be opened: the caller says so, nothing is touched.
  if (isLocked()) return result
  const folders: Array<[string, (name: string) => boolean]> = [[copiesFolder(), (name) => LOCAL_COPY.test(name)]]
  const weekly = data.settings.autoCopyFolder
  if (weekly) folders.push([weekly, (name) => copyNames([name]).length > 0])
  for (const [folder, wanted] of folders) {
    if (!existsSync(folder)) continue
    let names: string[] = []
    try {
      names = readdirSync(folder).filter(wanted)
    } catch {
      continue
    }
    for (const name of names) {
      // A placeholder of iCloud Drive holds no text here: the real file is not on this disk.
      if (name.endsWith('.icloud')) {
        result.skipped += 1
        continue
      }
      const done = cleanCopy(join(folder, name), id)
      if (done === 'cleaned') result.cleaned += 1
      if (done === 'skipped') result.skipped += 1
    }
  }
  return result
}

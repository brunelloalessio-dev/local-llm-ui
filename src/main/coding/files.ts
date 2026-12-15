// Reading and writing the files of a repository for the Coding mode. Writes keep a copy of what was there,
// so a step can be undone while the file is still as it was left.
import { createHash, randomUUID } from 'crypto'
import { app } from 'electron'
import {
  chmodSync,
  closeSync,
  existsSync,
  mkdirSync,
  openSync,
  readdirSync,
  readFileSync,
  readSync,
  renameSync,
  rmSync,
  statSync,
  unlinkSync,
  writeFileSync
} from 'fs'
import { dirname, join } from 'path'
import { CHANGE_BACKUP_DAYS, CODING_READ_MAX, CODING_SEARCH_MAX, CODING_TREE_MAX } from '../../shared/limits'
import { git } from './git'

/**
 * The hash of a text, to know later whether a file is still as a step left it.
 *
 * @param text - the content
 * @returns hex sha256
 */
export const hashOf = (text: string): string => createHash('sha256').update(text).digest('hex')

/**
 * The files of a repository, as git sees them: tracked and new ones, without the ignored.
 *
 * @param repo - the repository
 * @param under - a folder inside it, relative, or empty for all
 * @returns the paths, one per line, cut to the limit with a note
 */
export async function tree(repo: string, under: string): Promise<string> {
  const args = ['ls-files', '--cached', '--others', '--exclude-standard']
  const result = await git(repo, under && under !== '.' ? [...args, '--', under] : args)
  if (!result.ok) return result.err || 'git ls-files failed'
  const files = [...new Set(result.out.split('\n').filter(Boolean))]
  const shown = files.slice(0, CODING_TREE_MAX)
  const more = files.length - shown.length
  return [...shown, ...(more > 0 ? [`… e altri ${more} file: chiedi una cartella più piccola.`] : [])].join('\n')
}

/**
 * Reads a file, or some of its lines, numbered.
 *
 * @param full - the absolute path, already confined
 * @param from - first line, from 1
 * @param count - how many lines; all that fit by default
 * @returns the numbered lines, with where to go on if the file is longer
 */
export function readLines(full: string, from = 1, count = 0): string {
  if (!existsSync(full)) return 'Il file non esiste.'
  if (statSync(full).isDirectory()) return 'È una cartella: usa leggi_albero.'
  const lines = readFileSync(full, 'utf8').split('\n')
  const start = Math.max(1, Math.floor(from) || 1)
  const out: string[] = []
  let size = 0
  let at = start
  for (; at <= lines.length && (!count || at < start + count); at += 1) {
    const line = `${at}\t${lines[at - 1]}`
    if (size + line.length > CODING_READ_MAX) break
    out.push(line)
    size += line.length + 1
  }
  if (at <= lines.length) out.push(`… il file ha ${lines.length} righe: continua da_riga ${at}.`)
  return out.join('\n')
}

/**
 * Searches a text in the files of the repository, as written (not a pattern).
 *
 * @param repo - the repository
 * @param text - what to look for
 * @param under - a folder inside it, or empty
 * @returns `file:line:text` lines, cut to the limit
 */
export async function searchCode(repo: string, text: string, under: string): Promise<string> {
  const args = ['grep', '-n', '-I', '--untracked', '--fixed-strings', '-e', text]
  const result = await git(repo, under && under !== '.' ? [...args, '--', under] : args)
  // git grep ends with 1 when nothing is found.
  if (!result.ok && !result.out) return result.err ? result.err : 'Nessun risultato.'
  const lines = result.out.split('\n').filter(Boolean)
  const shown = lines.slice(0, CODING_SEARCH_MAX).map((line) => line.slice(0, 300))
  const more = lines.length - shown.length
  return [...shown, ...(more > 0 ? [`… e altri ${more} risultati.`] : [])].join('\n')
}

/** The folder of the copies kept before a change, one subfolder per chat. */
const backupsFolder = (conversationId: string): string =>
  join(app.getPath('userData'), 'coding-backups', conversationId.replace(/[^\w-]/g, '_'))

/**
 * Removes the copies of a chat older than `CHANGE_BACKUP_DAYS`, whenever that chat changes a file again: after
 * that «Undo» answers that the copy is gone. The copies of a chat that no longer writes stay until then.
 *
 * @param folder - the copies of one chat
 */
function pruneBackups(folder: string): void {
  const limit = Date.now() - CHANGE_BACKUP_DAYS * 86_400_000
  let names: string[] = []
  try {
    names = readdirSync(folder)
  } catch {
    return // No folder yet: nothing to remove.
  }
  for (const name of names) {
    try {
      const path = join(folder, name)
      if (statSync(path).mtimeMs < limit) rmSync(path, { force: true })
    } catch {
      // A copy that went away meanwhile: the others still get their turn.
    }
  }
}

/**
 * Whether a file holds bytes that are not text (a NUL in its first 8 KB), so reading it as text and
 * writing it back would corrupt it.
 *
 * @param full - the absolute path
 * @returns true for a binary file; false for text or a file that does not exist
 */
export function isBinaryFile(full: string): boolean {
  if (!existsSync(full) || statSync(full).isDirectory()) return false
  const fd = openSync(full, 'r')
  try {
    const head = Buffer.alloc(8192)
    return head.subarray(0, readSync(fd, head, 0, head.length, 0)).includes(0)
  } finally {
    closeSync(fd)
  }
}

/**
 * What a file holds now, or null if it does not exist.
 *
 * @param full - the absolute path
 * @returns its text, or null
 */
export function currentText(full: string): string | null {
  return existsSync(full) && !statSync(full).isDirectory() ? readFileSync(full, 'utf8') : null
}

/**
 * Writes a file, or deletes it with `text` null, after keeping a copy of what was there.
 *
 * @param conversationId - the chat, for the copies
 * @param full - the absolute path, already confined
 * @param text - the new content, or null to delete
 * @returns the name of the copy and the hash of the result, for undo
 * @throws if the file cannot be written
 */
export function changeFile(
  conversationId: string,
  full: string,
  text: string | null
): { backup: string; after: string } {
  const before = currentText(full)
  const folder = backupsFolder(conversationId)
  pruneBackups(folder)
  mkdirSync(folder, { recursive: true })
  const backup = randomUUID()
  // A file that did not exist is marked as such: undo deletes it.
  writeFileSync(join(folder, backup), JSON.stringify({ existed: before !== null, text: before ?? '' }), 'utf8')
  if (text === null) {
    if (before !== null) unlinkSync(full)
    return { backup, after: '' }
  }
  mkdirSync(dirname(full), { recursive: true })
  const temporary = `${full}.fioca-${backup.slice(0, 8)}.tmp`
  writeFileSync(temporary, text, 'utf8')
  // ! The new file replaces the old one: it keeps its permissions, or a script loses its «executable».
  if (before !== null) chmodSync(temporary, statSync(full).mode & 0o7777)
  renameSync(temporary, full)
  return { backup, after: hashOf(text) }
}

/**
 * What a file held before a step, from the copy kept then.
 *
 * @param conversationId - the chat
 * @param backup - the name of the copy
 * @returns whether it existed and its text, or null if the copy is gone or broken
 */
export function savedBefore(conversationId: string, backup: string): { existed: boolean; text: string } | null {
  const copy = join(backupsFolder(conversationId), backup.replace(/[^\w-]/g, ''))
  try {
    return JSON.parse(readFileSync(copy, 'utf8')) as { existed: boolean; text: string }
  } catch {
    return null
  }
}

/**
 * Puts a file back as it was before a step, only if nobody changed it since.
 *
 * @param conversationId - the chat
 * @param full - the absolute path
 * @param backup - the name of the copy
 * @param after - the hash the step left, empty for a deletion
 * @returns done, or why not: `changed` if the file moved on, `gone` if the copy is missing
 */
export function undoChange(
  conversationId: string,
  full: string,
  backup: string,
  after: string
): 'ok' | 'changed' | 'gone' {
  const copy = join(backupsFolder(conversationId), backup.replace(/[^\w-]/g, ''))
  if (!existsSync(copy)) return 'gone'
  const now = currentText(full)
  const stillAsLeft = after ? now !== null && hashOf(now) === after : now === null
  if (!stillAsLeft) return 'changed'
  const saved = JSON.parse(readFileSync(copy, 'utf8')) as { existed: boolean; text: string }
  if (saved.existed) {
    mkdirSync(dirname(full), { recursive: true })
    writeFileSync(full, saved.text, 'utf8')
  } else if (now !== null) {
    rmSync(full)
  }
  return 'ok'
}

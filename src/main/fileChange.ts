import { createHash } from 'node:crypto'
import { chmod, copyFile, mkdir, readFile, rename, rm, stat, writeFile } from 'node:fs/promises'
import { basename, join } from 'node:path'
import { FILE_MAX } from '../shared/limits'
import type { PatchEdit, PatchFile } from '../shared/patch'

/** The text of a file with the edits applied, or why they cannot be. */
export type Planned = { before: string; after: string } | { errore: string }

/**
 * A fingerprint of a text.
 *
 * @param text - the text
 * @returns its SHA-256 in hexadecimal
 */
export function hashOf(text: string): string {
  return createHash('sha256').update(text).digest('hex')
}

/**
 * Reads a file as text, refusing what is too big or not text.
 *
 * @param path - the file
 * @returns the text, or why it was not read
 */
async function readText(path: string): Promise<string | { errore: string }> {
  try {
    if ((await stat(path)).size > FILE_MAX) return { errore: `${basename(path)} è troppo grande` }
    const data = await readFile(path)
    if (data.subarray(0, 8000).includes(0)) return { errore: `${basename(path)} non è un file di testo` }
    const text = data.toString('utf8')
    // Not UTF-8 (Latin-1, Windows-1252): writing it back would lose the accents.
    return text.includes('\uFFFD') ? { errore: `${basename(path)} non è in UTF-8` } : text
  } catch {
    return { errore: `${basename(path)} non si legge più` }
  }
}

/**
 * Applies the edits to a text. Each text to find must occur exactly once, so an edit never lands
 * somewhere the model did not mean. A file with Windows line endings is matched the same.
 *
 * @param text - the file as it is now
 * @param edits - the edits, applied in order
 * @param name - the file name, for the error
 * @returns the text after the edits, or why they cannot be applied
 */
export function applyEdits(text: string, edits: PatchEdit[], name = 'il file'): { after: string } | { errore: string } {
  const crlf = text.includes('\r\n')
  /** The model writes line breaks as `\n`: in a file that uses `\r\n` they are converted. */
  const fit = (value: string) => (crlf ? value.replace(/\r?\n/g, '\r\n') : value)
  let after = text
  for (const [index, edit] of edits.entries()) {
    const find = fit(edit.find)
    const first = after.indexOf(find)
    if (first === -1)
      return { errore: `modifica ${index + 1} di ${name}: il testo da trovare non c’è (è cambiato il file?)` }
    if (after.indexOf(find, first + 1) !== -1)
      return { errore: `modifica ${index + 1} di ${name}: il testo da trovare compare più volte, allungalo` }
    after = after.slice(0, first) + fit(edit.replace) + after.slice(first + find.length)
  }
  return { after }
}

/**
 * Reads a file and applies the edits, without writing anything.
 *
 * @param path - the file
 * @param edits - the edits
 * @returns the text before and after, or why it cannot be done
 */
export async function planChange(path: string, edits: PatchEdit[]): Promise<Planned> {
  const before = await readText(path)
  if (typeof before !== 'string') return before
  const done = applyEdits(before, edits, basename(path))
  return 'errore' in done ? done : { before, after: done.after }
}

/**
 * Writes the changes of a card. Everything is checked first: if one file cannot be changed, none is.
 * The old texts are copied to `backupFolder` for «Undo».
 *
 * @param files - the files of the card
 * @param backupFolder - an empty folder to keep the old texts in
 * @returns the files with the fingerprint of what was written, or why nothing was written
 */
export async function writeChanges(
  files: PatchFile[],
  backupFolder: string
): Promise<{ files: PatchFile[] } | { errore: string }> {
  const planned: { file: PatchFile; after: string }[] = []
  for (const file of files) {
    const result = await planChange(file.path, file.edits)
    if ('errore' in result) return result
    planned.push({ file, after: result.after })
  }
  await mkdir(backupFolder, { recursive: true })
  const written: PatchFile[] = []
  try {
    for (const [index, { file, after }] of planned.entries()) {
      await copyFile(file.path, join(backupFolder, `${index}-${basename(file.path)}`))
      await replaceFile(file.path, after)
      written.push({ ...file, appliedHash: hashOf(after) })
    }
  } catch (error) {
    // ! All or nothing: a file that fails halfway puts back the ones already written.
    await putBack(written, backupFolder)
    return { errore: error instanceof Error ? error.message : 'scrittura non riuscita' }
  }
  return { files: written }
}

/**
 * Puts the old text back in files this run already wrote, ignoring what cannot be put back.
 *
 * @param written - the files written so far, in the order of the card
 * @param backupFolder - where the old texts were kept
 */
async function putBack(written: PatchFile[], backupFolder: string): Promise<void> {
  for (const [index, file] of written.entries()) {
    try {
      await replaceFile(file.path, await readFile(join(backupFolder, `${index}-${basename(file.path)}`), 'utf8'))
    } catch {
      // Nothing more can be done for this one: the next ones are still tried.
    }
  }
}

/**
 * Puts the old texts back, but only in files nobody changed since: «Undo» never covers someone else's work.
 *
 * @param files - the files of the card, as written
 * @param backupFolder - where the old texts were kept
 * @returns nothing, or why it could not be undone
 */
export async function restoreChanges(files: PatchFile[], backupFolder: string): Promise<{ errore?: string }> {
  for (const file of files) {
    const now = await readText(file.path)
    if (typeof now !== 'string' || hashOf(now) !== file.appliedHash)
      return { errore: `${file.name} è cambiato dopo le modifiche: non si torna indietro da qui` }
  }
  for (const [index, file] of files.entries()) {
    const old = await readFile(join(backupFolder, `${index}-${basename(file.path)}`), 'utf8')
    await replaceFile(file.path, old)
  }
  return {}
}

/**
 * Writes a file through a temporary one, so a crash never leaves half a file.
 *
 * @param path - the file
 * @param text - what it becomes
 */
async function replaceFile(path: string, text: string): Promise<void> {
  const temporary = `${path}.fioca-tmp`
  const mode = (await stat(path)).mode & 0o7777
  try {
    await writeFile(temporary, text, 'utf8')
    await chmod(temporary, mode)
    await rename(temporary, path)
  } catch (error) {
    await rm(temporary, { force: true })
    throw error
  }
}

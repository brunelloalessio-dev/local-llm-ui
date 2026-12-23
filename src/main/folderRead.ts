/**
 * The text of a folder named in a message: the names of one level, and the text of the
 * files Fioca already knows how to read.
 * ! Called only after permission, and only from the window. The model has no tool that reaches here.
 */
import { lstatSync, readdirSync, readFileSync, statSync } from 'fs'
import { app } from 'electron'
import { basename, extname, join, sep } from 'path'
import {
  AUDIO_MAX,
  FILE_MAX,
  FOLDER_AUDIO_MAX,
  FOLDER_AUDIO_MS_MAX,
  FOLDER_CHARS_MAX,
  FOLDER_FILES_MAX,
  FOLDER_NAMES_MAX
} from '../shared/limits'
import { officeText } from '../shared/office/officeText'
import { oldOfficeText } from './oldOffice'
import { transcribeAudio } from './audioText'
import { invoiceText } from '../shared/invoice'
import { computerTexts } from './language'
import { pdfPlainText } from './pdfText'
import type { AskPassword } from '../shared/pdfPassword'

const PHOTO = new Set(['.jpg', '.jpeg', '.png', '.webp', '.gif'])
const OFFICE = new Set(['.docx', '.xlsx', '.epub'])
const AUDIO = new Set(['.m4a', '.mp3', '.wav', '.aac', '.aif', '.aiff', '.caf', '.opus', '.ogg', '.oga'])

/** One entry of the folder, after links have been followed. */
type Entry = { name: string; path: string; directory: boolean; size: number; modified: number }

/**
 * The entries of a folder, hidden ones left out, directories first.
 *
 * @param folderPath The folder.
 * @returns The entries that could be looked at.
 */
function listedEntries(folderPath: string): Entry[] {
  const entries: Entry[] = []
  for (const entry of readdirSync(folderPath, { withFileTypes: true })) {
    if (entry.name.startsWith('.')) continue
    const path = join(folderPath, entry.name)
    try {
      const info = statSync(path)
      // A link is whatever it points to. A folder is not opened: only its name is kept.
      if (!info.isDirectory() && !info.isFile()) continue
      entries.push({ name: entry.name, path, directory: info.isDirectory(), size: info.size, modified: info.mtimeMs })
    } catch {
      continue
    }
  }
  entries.sort((a, b) => Number(b.directory) - Number(a.directory) || a.name.localeCompare(b.name, 'it'))
  return entries
}

/**
 * How big a file is, for the line that only names it.
 *
 * @param file Its path.
 * @returns For example ` (12 KB)`, or empty when the size is unknown.
 */
function sizeLabel(file: string): string {
  try {
    const bytes = statSync(file).size
    const texts = computerTexts().computer.files
    if (bytes < 1024 * 1024) return ` (${Math.max(1, Math.round(bytes / 1024))} KB)`
    return ` (${(bytes / 1024 / 1024).toFixed(1).replace('.', texts.decimal)} MB)`
  } catch {
    return ''
  }
}

/**
 * The text of one file, when it is a kind Fioca already reads.
 *
 * @param file The file.
 * @param ask Asks for the password of a locked PDF.
 * @param pdfPages How many pages of a PDF are read, when not the usual ones.
 * @returns The text, an empty string when there is none, or `'error'` when it could not be opened.
 */
async function knownText(file: Entry, ask?: AskPassword, pdfPages?: number): Promise<string | 'error'> {
  const ext = extname(file.name).toLowerCase()
  // A voice memo is read by the speech recognition of the Mac, on this computer. Without it the file is only named.
  if (AUDIO.has(ext)) {
    if (file.size > AUDIO_MAX) return ''
    try {
      const language = app.getPreferredSystemLanguages()[0]?.replace('_', '-') ?? ''
      const heard = await transcribeAudio(new Uint8Array(readFileSync(file.path)), ext.slice(1), language)
      return 'text' in heard ? heard.text.trim() : ''
    } catch {
      return 'error'
    }
  }
  if (file.size > FILE_MAX || PHOTO.has(ext)) return ''
  try {
    const data = readFileSync(file.path)
    if (ext === '.pdf') return (await pdfPlainText(data, ask, pdfPages)).trim()
    if (ext === '.doc' || ext === '.xls') return (await oldOfficeText(data, ext.slice(1))).trim()
    if (OFFICE.has(ext)) return (await officeText(data, ext.slice(1))).trim()
    // An e-invoice, plain or signed, is written out as its lines; any other XML stays as it is.
    if (ext === '.xml' || ext === '.p7m') {
      const invoice = invoiceText(data, ext === '.p7m', computerTexts().allegati.invoice)
      if (invoice !== null) return invoice
      if (ext === '.p7m') return ''
    }
    // Code, notes, logs: without a zero byte in the head it is text, as for a file named on its own.
    if (data.subarray(0, 8000).includes(0)) return ''
    return data.toString('utf8').trim()
  } catch {
    return 'error'
  }
}

/**
 * The text of one file picked on its own, with the readers of a folder (PDF, Word, Excel, text).
 *
 * @param path - the file
 * @param ask - asks for the password of a locked PDF; without it, that file is an error
 * @param pdfPages - how many pages of a PDF are read, when not the usual ones
 * @returns the text, an empty string when there is none (a scanned PDF, a photo), or `'error'`
 */
export async function readOneFile(path: string, ask?: AskPassword, pdfPages?: number): Promise<string | 'error'> {
  try {
    const stat = statSync(path)
    if (!stat.isFile()) return 'error'
    const entry = { name: basename(path), path, directory: false, size: stat.size, modified: stat.mtimeMs }
    return await knownText(entry, ask, pdfPages)
  } catch {
    return 'error'
  }
}

/**
 * The texts of the files, stopping at the file count and at the character count.
 *
 * @param files The files of this level, directories already removed.
 * @returns The sections to append, and how many files were left unread.
 */
async function fileBodies(files: Entry[]): Promise<{ bodies: string[]; left: number }> {
  const texts = computerTexts().computer.files
  const bodies: string[] = []
  let used = 0
  let read = 0
  let left = 0
  let stopped = false
  // Transcribing is slow: a folder of recordings must not keep the computer busy for hours.
  let audioDone = 0
  const audioStart = Date.now()
  for (const file of files) {
    const isAudio = AUDIO.has(extname(file.name).toLowerCase())
    if (isAudio && (audioDone >= FOLDER_AUDIO_MAX || Date.now() - audioStart > FOLDER_AUDIO_MS_MAX)) stopped = true
    if (isAudio && !stopped) audioDone += 1
    if (stopped || read >= FOLDER_FILES_MAX) {
      left += 1
      continue
    }
    const text = await knownText(file)
    if (text === 'error') {
      read += 1
      bodies.push('', texts.fileUnread(file.name))
      continue
    }
    if (!text) continue
    read += 1
    const room = FOLDER_CHARS_MAX - used
    if (text.length > room) {
      const part = text.slice(0, Math.max(0, room)).trimEnd()
      if (part) bodies.push('', `[${file.name}]`, part)
      bodies.push(texts.fileCut(file.name))
      stopped = true
      continue
    }
    used += text.length
    bodies.push('', `[${file.name}]`, text)
  }
  return { bodies, left }
}

/**
 * Lists a folder and reads the files of that level.
 *
 * @param folderPath The folder.
 * @returns The listing, as the text of one document.
 */
export async function folderReport(folderPath: string): Promise<string> {
  const entries = listedEntries(folderPath)
  const texts = computerTexts().computer.files
  const names = entries
    .slice(0, FOLDER_NAMES_MAX)
    .map((entry) => (entry.directory ? `${entry.name}${sep}` : `${entry.name}${sizeLabel(entry.path)}`))
  if (entries.length > FOLDER_NAMES_MAX) names.push(texts.more(entries.length - FOLDER_NAMES_MAX))
  const { bodies, left } = await fileBodies(entries.filter((entry) => !entry.directory))
  const head = [texts.listingOf(folderPath), texts.listingNote]
  if (left) head.push(texts.filesLeft(left))
  return [...head, '', ...(names.length ? names : [texts.empty]), ...bodies].join('\n')
}

/**
 * The text of the files of a folder that are newer than a moment, for an automation that watches it.
 * Only this level and only files, oldest first; links are skipped, so nothing outside the folder is read.
 *
 * @param folderPath The folder.
 * @param since Moment in milliseconds: only files changed after it count.
 * @returns The text and the moment up to which files were read (`null`: all of them), or null when nothing is new.
 * @throws When the folder cannot be opened.
 */
export async function newFilesReport(
  folderPath: string,
  since: number
): Promise<{ text: string; readUntil: number | null } | null> {
  const fresh = listedEntries(folderPath)
    .filter((entry) => !entry.directory && entry.modified > since && !lstatSync(entry.path).isSymbolicLink())
    .sort((a, b) => a.modified - b.modified)
  if (!fresh.length) return null
  const texts = computerTexts().computer.files
  const names = fresh.slice(0, FOLDER_NAMES_MAX).map((entry) => `${entry.name}${sizeLabel(entry.path)}`)
  const { bodies, left } = await fileBodies(fresh)
  const head = [texts.newFilesOf(folderPath), texts.listingNote]
  if (left) head.push(texts.filesLeft(left))
  // What was left unread is new again at the next run: the mark stops at the last file that was read.
  const readUntil = left ? (fresh[fresh.length - left - 1]?.modified ?? since) : null
  return { text: [...head, '', ...names, ...bodies].join('\n'), readUntil }
}

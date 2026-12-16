import { ipcMain, Notification } from 'electron'
import { existsSync, mkdirSync, readdirSync, readFileSync, renameSync, statSync, unlinkSync, writeFileSync } from 'fs'
import { homedir } from 'os'
import { join } from 'path'
import { copiesToRemove, copyDay, copyFileName, copyNames, isCopyDue } from '../shared/autoCopy'
import type { AutoCopyStatus } from '../shared/types'
import { computerTexts } from './language'
import { isLocked } from './storage/dataKey'
import { chatsInCopy, getSettings, exportArchiveForCopy } from './store'

/** How often the app looks whether a copy is due: the computer may stay on for weeks. */
const CHECK_EVERY_MS = 60 * 60 * 1000

/** Why the last attempt failed, until the next one. */
let lastError: AutoCopyStatus['error'] = ''

/** How long the answer of an opened copy is trusted: a disk can go bad with the file untouched. */
const OPEN_AGAIN_MS = 24 * 60 * 60 * 1000

/** The last copy opened again: which one, when, and what was inside. */
let opened: { file: string; at: number; chats: number | null } | null = null

/** The copy already warned about, so that it is said once. */
let warned = ''

/**
 * Opens a copy again and counts its chats.
 *
 * @param path - the copy
 * @param now - the current time
 * @returns the chats inside, or null when it does not open
 */
function openCopyFile(path: string, now = Date.now()): number | null {
  try {
    const { size, mtimeMs } = statSync(path)
    const file = `${path}:${size}:${mtimeMs}`
    if (opened?.file === file && now - opened.at < OPEN_AGAIN_MS) return opened.chats
    let chats: number | null = null
    try {
      chats = chatsInCopy(JSON.parse(readFileSync(path, 'utf8')))
    } catch {
      // Not even JSON: it stays null.
    }
    opened = { file, at: now, chats }
    return chats
  } catch {
    return null
  }
}

/**
 * The newest copy of a folder that is really on this disk, opened again.
 *
 * @param folder - the folder of the copies
 * @param names - what it holds
 * @returns the path and its chats, or null with no copy or only a placeholder of iCloud Drive
 */
function newestCopy(folder: string, names: string[]): { path: string; chats: number | null } | null {
  const name = copyNames(names).pop()
  // A file iCloud Drive moved away holds no text here: it says nothing about the copy.
  if (!name || name.endsWith('.icloud')) return null
  const path = join(folder, name)
  return { path, chats: openCopyFile(path) }
}

/** Remembers that the newest copy does not open, and says it once for each file. */
function reportUnreadable(path: string): void {
  lastError = 'unreadable'
  if (warned === path) return
  warned = path
  if (Notification?.isSupported?.())
    new Notification({ title: 'Fioca', body: computerTexts().computer.copyUnreadable }).show()
}

/**
 * Whether a path is an existing folder.
 *
 * @param path - the path to look at
 * @returns true for a folder
 */
function isFolder(path: string): boolean {
  try {
    return statSync(path).isDirectory()
  } catch {
    return false
  }
}

/**
 * Makes the weekly copy if the folder is set and the last one is a week old. A failure is
 * only remembered for the screen: it must never get in the way of the chats.
 * ! It never creates the folder: a disk that is not plugged in must not be replaced by a
 * ! folder of the same name on the computer. Only files named like a copy are removed.
 *
 * @param now - the current time
 */
export function checkAutoCopy(now = new Date()): void {
  // ! With the chats waiting for their phrase the memory is empty: a copy made now would be empty and
  // would push the real ones out of the folder.
  if (isLocked()) return
  const folder = getSettings().autoCopyFolder
  if (!folder) {
    lastError = ''
    return
  }
  if (!isFolder(folder)) {
    lastError = 'missing'
    return
  }
  try {
    const names = readdirSync(folder)
    if (!isCopyDue(names, now.getTime())) {
      lastError = ''
      const newest = newestCopy(folder, names)
      if (newest && newest.chats === null) reportUnreadable(newest.path)
      return
    }
    const name = copyFileName(now)
    const target = join(folder, name)
    writeFileSync(`${target}.tmp`, JSON.stringify(exportArchiveForCopy()), 'utf8')
    renameSync(`${target}.tmp`, target)
    // ! Opened again before the old ones go: a copy that does not open must not push out one that does.
    if (openCopyFile(target) === null) return reportUnreadable(target)
    for (const old of copiesToRemove([...names, name])) unlinkSync(join(folder, old))
    lastError = ''
  } catch (error) {
    console.error('Automatic copy failed:', error instanceof Error ? error.message : error)
    lastError = 'write'
  }
}

/**
 * The state of the weekly copy, for the Settings screen.
 *
 * @returns the time of the newest copy and the last error, if any
 */
export function autoCopyStatus(): AutoCopyStatus {
  const folder = getSettings().autoCopyFolder
  if (!folder || !existsSync(folder)) return { last: null, chats: null, error: folder ? 'missing' : '' }
  try {
    const names = readdirSync(folder)
    const name = copyNames(names).pop()
    const last = name ? copyDay(name) : null
    // Without the phrase nothing opens: it is not the copy that is broken.
    const newest = isLocked() ? null : newestCopy(folder, names)
    if (newest && newest.chats === null) return { last, chats: null, error: lastError || 'unreadable' }
    return { last, chats: newest?.chats ?? null, error: lastError === 'unreadable' ? '' : lastError }
  } catch {
    return { last: null, chats: null, error: 'missing' }
  }
}

/** Looks now and then, starting a moment after the app opens. */
export function startAutoCopy(): void {
  setTimeout(checkAutoCopy, 30_000).unref()
  setInterval(checkAutoCopy, CHECK_EVERY_MS).unref()
}

/**
 * The folder «Fioca» inside iCloud Drive, made if it is missing. Only on a Mac where iCloud Drive is on.
 * ! The copy is in clear unless encryption is on: whoever enters the Apple account can read it. The screen says so.
 *
 * @returns its path, or null where iCloud Drive is not there
 */
function icloudCopyFolder(): string | null {
  if (process.platform !== 'darwin') return null
  const drive = join(homedir(), 'Library', 'Mobile Documents', 'com~apple~CloudDocs')
  if (!isFolder(drive)) return null
  const folder = join(drive, 'Fioca')
  try {
    mkdirSync(folder, { recursive: true })
    return folder
  } catch {
    return null
  }
}

// Only the window asks, like the other choices of the folder: never in `operations.ts`.
ipcMain.handle('copy:icloud', () => icloudCopyFolder())

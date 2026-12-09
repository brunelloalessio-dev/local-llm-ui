import { existsSync, readdirSync, renameSync, statSync, unlinkSync, writeFileSync } from 'fs'
import { join } from 'path'
import { copiesToRemove, copyDay, copyFileName, copyNames, isCopyDue } from '../shared/autoCopy'
import type { AutoCopyStatus } from '../shared/types'
import { getSettings, exportArchive } from './store'

/** How often the app looks whether a copy is due: the computer may stay on for weeks. */
const CHECK_EVERY_MS = 60 * 60 * 1000

/** Why the last attempt failed, until the next one. */
let lastError: AutoCopyStatus['error'] = ''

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
      return
    }
    const name = copyFileName(now)
    const target = join(folder, name)
    writeFileSync(`${target}.tmp`, JSON.stringify(exportArchive()), 'utf8')
    renameSync(`${target}.tmp`, target)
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
  if (!folder || !existsSync(folder)) return { last: null, error: folder ? 'missing' : '' }
  try {
    const newest = copyNames(readdirSync(folder)).pop()
    return { last: newest ? copyDay(newest) : null, error: lastError }
  } catch {
    return { last: null, error: 'missing' }
  }
}

/** Looks now and then, starting a moment after the app opens. */
export function startAutoCopy(): void {
  setTimeout(checkAutoCopy, 30_000).unref()
  setInterval(checkAutoCopy, CHECK_EVERY_MS).unref()
}

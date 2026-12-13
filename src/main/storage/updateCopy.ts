// The copy made before a new version touches the chats, and the list of the copies kept on this computer.
import { app } from 'electron'
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, unlinkSync, writeFileSync } from 'fs'
import { join } from 'path'
import type { LocalCopy } from '../../shared/types'
import { copiesFolder, dailyCopies, filePath } from './disk'

/** A copy made before an update: the version it came before. */
const BEFORE_UPDATE = /^prima-della-(\d+\.\d+\.\d+)\.json$/
/** A daily copy: its day. */
const DAILY = /^dati-(\d{4}-\d{2}-\d{2})\.json$/
/** How many copies of before an update are kept. */
const KEPT = 3

/** Compares two versions such as `2.3.0`, oldest first. */
const byVersion = (a: string, b: string): number => a.localeCompare(b, 'en', { numeric: true })

/**
 * The names of the copies made before an update.
 *
 * @returns oldest first; empty if the folder cannot be read
 */
function updateCopies(): string[] {
  try {
    return readdirSync(copiesFolder())
      .filter((name) => BEFORE_UPDATE.test(name))
      .sort(byVersion)
  } catch {
    return []
  }
}

/**
 * On the first start of a version, copies the data file as the previous one left it.
 * ! Called before the store is read, which may rewrite the file.
 * A failure is only logged: it must not stop the start.
 *
 * @param version - the version that is starting
 */
export function copyBeforeUpdate(version = app.getVersion()): void {
  const mark = join(app.getPath('userData'), 'last-version.txt')
  try {
    const last = existsSync(mark) ? readFileSync(mark, 'utf8').trim() : ''
    if (last === version) return
    if (existsSync(filePath())) {
      mkdirSync(copiesFolder(), { recursive: true })
      copyFileSync(filePath(), join(copiesFolder(), `prima-della-${version}.json`))
      for (const old of updateCopies().slice(0, -KEPT)) unlinkSync(join(copiesFolder(), old))
    }
    mkdirSync(app.getPath('userData'), { recursive: true })
    writeFileSync(mark, version, 'utf8')
  } catch (error) {
    console.error('Copia prima dell’aggiornamento non riuscita:', error instanceof Error ? error.message : error)
  }
}

/**
 * The copies that can be put back: those made before an update, then the daily ones, newest first.
 *
 * @returns the list
 */
export function localCopies(): LocalCopy[] {
  const updates = updateCopies()
    .reverse()
    .map((name) => ({ name, version: BEFORE_UPDATE.exec(name)![1] }))
  const days = dailyCopies()
    .reverse()
    .map((name) => ({ name, day: DAILY.exec(name)![1] }))
  return [...updates, ...days]
}

/**
 * The text of one of the listed copies.
 *
 * @param name - a name from `localCopies`, not trusted
 * @returns the parsed file, or null if it is not one of the copies or cannot be read
 */
export function readLocalCopy(name: unknown): unknown {
  const found = localCopies().find((copy) => copy.name === name)
  if (!found) return null
  try {
    return JSON.parse(readFileSync(join(copiesFolder(), found.name), 'utf8')) as unknown
  } catch {
    return null
  }
}

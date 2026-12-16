// The latest errors, kept in a small file next to the chats so they are still there after a restart. The
// texts are cleaned before they are stored (`cleanErrorText`): no addresses, paths, e-mails or keys.
import { app } from 'electron'
import { readFileSync, renameSync, rmSync, writeFileSync } from 'fs'
import { join } from 'path'
import { cleanErrorText, readErrorLog, type ErrorEntry, type ErrorSource } from '../shared/errorLog'
import { ERROR_LOG_MAX } from '../shared/limits'

/** The latest errors, newest first; read from disk the first time they are needed. */
let entries: ErrorEntry[] | null = null

/** @returns the file next to the chats; a test copy has its own folder, so its own log */
const logFile = (): string => join(app.getPath('userData'), 'error-log.json')

/** @returns the log in memory, read from disk once; an unreadable file counts as empty */
function current(): ErrorEntry[] {
  if (entries) return entries
  try {
    entries = readErrorLog(JSON.parse(readFileSync(logFile(), 'utf8')))
  } catch {
    entries = []
  }
  return entries
}

/** Writes the log through a temporary file. A failure costs only the log, never the work that failed. */
function save(): void {
  try {
    writeFileSync(`${logFile()}.tmp`, JSON.stringify(current()))
    renameSync(`${logFile()}.tmp`, logFile())
  } catch {
    // The errors stay in memory until Fioca closes.
  }
}

/**
 * Remembers one error. The text is cleaned here, so nothing personal is ever stored.
 *
 * @param source Which part failed.
 * @param raw The error text, as it came.
 */
export function recordError(source: ErrorSource, raw: string): void {
  const text = cleanErrorText(raw)
  if (!text) return
  const list = current()
  list.unshift({ quando: new Date().toISOString(), fonte: source, testo: text })
  if (list.length > ERROR_LOG_MAX) list.length = ERROR_LOG_MAX
  save()
}

/**
 * The errors kept so far.
 *
 * @returns a copy, newest first
 */
export function recentErrors(): ErrorEntry[] {
  return current().map((entry) => ({ ...entry }))
}

/**
 * Forgets every error, on disk too.
 *
 * @returns the log, now empty
 */
export function clearErrors(): ErrorEntry[] {
  entries = []
  rmSync(logFile(), { force: true })
  return []
}

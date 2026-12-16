import { ERROR_LOG_MAX } from './limits'
import { isObject } from './validate'

/** Where an error came from. ! Stored on disk: the names do not change. */
export type ErrorSource = 'modello' | 'ricerca' | 'automazione' | 'strumento' | 'telegram'

/** Every source, to check what is read back from the disk. */
const SOURCES: ErrorSource[] = ['modello', 'ricerca', 'automazione', 'strumento', 'telegram']

/** One line of the error log. ! Stored on disk (`error-log.json`): the names do not change. */
export type ErrorEntry = {
  /** ISO time. */
  quando: string
  fonte: ErrorSource
  /** Already cleaned: no addresses, paths, e-mails or keys. */
  testo: string
}

/**
 * Removes what could identify the user or their network from an error text, so the log
 * can be copied or sent without a second look.
 *
 * @param raw The error as it came.
 * @returns One line, at most 300 characters, with addresses, paths, e-mails, IPs and keys hidden.
 * @example cleanErrorText('fetch http://192.168.1.4:11434/api failed') // 'fetch [address] failed'
 */
export function cleanErrorText(raw: string): string {
  return raw
    .replace(/[a-z][a-z0-9+.-]*:\/\/[^\s"'<>)]+/gi, '[address]')
    .replace(/[\w.+-]+@[\w-]+\.[\w.-]+/g, '[e-mail]')
    .replace(/\b\d{1,3}(?:\.\d{1,3}){3}(?::\d+)?\b/g, '[address]')
    .replace(/\b(?:[0-9a-f]{0,4}:){2,7}[0-9a-f]{0,4}\b/gi, '[address]')
    .replace(/(?<![\w:])::1(?![\w:])/g, '[address]')
    .replace(/\b(?:[0-9a-f]{2}[:-]){5}[0-9a-f]{2}\b/gi, '[address]')
    .replace(/\b(ENOTFOUND|EAI_AGAIN|ECONNREFUSED|ETIMEDOUT|ECONNRESET)\s+[^\s"'<>)]+/g, '$1 [address]')
    .replace(/\b[\w-]+(?:\.[\w-]+)*\.(?:local|lan|home|internal)(?::\d+)?\b/gi, '[address]')
    .replace(/(?:~|[A-Za-z]:|\\\\)[\\/][^\s"'<>)]*|\\\\[^\s"'<>)]+/g, '[path]')
    .replace(/(?:^|(?<=[\s"'(=]))\/[^\s"'<>)/]+(?:\/[^\s"'<>)/]*)+/g, '[path]')
    .replace(/\b(?:sk|key|tok)[-_][\w-]{8,}/gi, '[key]')
    .replace(/\b[A-Za-z0-9_-]{32,}\b/g, '[key]')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 300)
}

/**
 * Reads the stored log, checking its shape. A damaged line is dropped, not the whole log, and every text
 * is cleaned again: the file could have been written by hand.
 *
 * @param value anything read from the file
 * @returns the entries that make sense, at most `ERROR_LOG_MAX`, newest first
 */
export function readErrorLog(value: unknown): ErrorEntry[] {
  if (!Array.isArray(value)) return []
  const entries: ErrorEntry[] = []
  for (const item of value) {
    if (!isObject(item) || typeof item.quando !== 'string' || Number.isNaN(Date.parse(item.quando))) continue
    if (!SOURCES.includes(item.fonte as ErrorSource) || typeof item.testo !== 'string') continue
    const text = cleanErrorText(item.testo)
    if (text) entries.push({ quando: item.quando.slice(0, 40), fonte: item.fonte as ErrorSource, testo: text })
    if (entries.length >= ERROR_LOG_MAX) break
  }
  return entries
}

/**
 * The log as plain text, ready to copy or save.
 *
 * @param entries Newest first.
 * @returns One line per error.
 */
export function errorLogText(entries: ErrorEntry[]): string {
  const lines = entries.map((entry) => `${entry.quando} · ${entry.fonte} · ${entry.testo}`)
  return ['Fioca', ...lines].join('\n')
}

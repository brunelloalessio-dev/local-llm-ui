/** Where an error came from. */
export type ErrorSource = 'modello' | 'ricerca' | 'automazione'

/** One line of the error log. */
export type ErrorEntry = {
  /** ISO time. */
  quando: string
  fonte: ErrorSource
  /** Already cleaned: no addresses, paths, e-mails or keys. */
  testo: string
}

/** How many errors are kept. */
export const ERROR_LOG_MAX = 50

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
 * The log as plain text, ready to copy or save.
 *
 * @param entries Newest first.
 * @returns One line per error.
 */
export function errorLogText(entries: ErrorEntry[]): string {
  const lines = entries.map((entry) => `${entry.quando} · ${entry.fonte} · ${entry.testo}`)
  return ['Fioca', ...lines].join('\n')
}

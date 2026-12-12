import type { ErrorEntry } from './errorLog'
import type { Testi } from './lingue/index'

/** The switches the «Health» page shows as on or off, in the order of the page. */
export type HealthSwitch = 'telegram' | 'calendar' | 'reminders' | 'code' | 'files' | 'mcp' | 'homeNetwork'

/** One look at how Fioca is doing. ! Only numbers and on/off: no chat text, no paths, no addresses. */
export type HealthReport = {
  version: string
  platform: string
  /** Whether the model server answers. */
  modelOnline: boolean
  /** The model loaded in memory, if one is. */
  modelLoaded: string
  chats: number
  /** Size of the data file, in bytes. */
  dataBytes: number
  switches: Record<HealthSwitch, boolean>
  /** The latest entry of the error log, if any. */
  lastError: ErrorEntry | null
}

/**
 * A size in bytes in words people read.
 *
 * @param bytes the size
 * @returns for example `1,2 MB`
 * @example sizeLabel(1_258_291) // '1,2 MB'
 */
export function sizeLabel(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1).replace('.', ',')} MB`
}

/**
 * The report as plain text, to paste into a message or an issue.
 *
 * @param report the report
 * @param words the texts of the language
 * @returns one line per voice
 */
export function healthText(report: HealthReport, words: Testi['health']): string {
  const lines = [
    `${words.version}: ${report.version} (${words.systemName(report.platform)})`,
    `${words.model}: ${report.modelOnline ? words.modelOn : words.modelOff}`,
    `${words.chats}: ${report.chats}`,
    `${words.space}: ${sizeLabel(report.dataBytes)}`,
    ...(Object.keys(report.switches) as HealthSwitch[]).map(
      (key) => `${words.switches[key]}: ${report.switches[key] ? words.on : words.off}`
    ),
    `${words.lastError}: ${report.lastError ? `${report.lastError.fonte} · ${report.lastError.testo}` : words.noError}`
  ]
  return lines.join('\n')
}

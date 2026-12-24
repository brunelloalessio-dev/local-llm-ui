import { devicePermissionsFrom, NO_PERMISSIONS } from '../../shared/devices'
import { searxngAddress } from '../../shared/searxng'
import { feedUrl, savedCalendarUrl } from '../../shared/ics'
import { app } from 'electron'
import { linguaDa, linguaValida, TESTI } from '../../shared/lingue/index'
import { existsSync } from 'fs'
import { defaultPython } from '../paths'
import { isPythonName } from '../../shared/python'
import { normalizeNotebooks } from '../../shared/notebooks'
import { VALID_TIME } from '../../shared/digest'
import { tagNamesFrom } from '../../shared/chatTag'
import { isQuickShortcut } from '../../shared/quickShortcut'
import {
  AUTO_COPY_FOLDER_MAX,
  AUTOMATION_PAUSE_MAX_MS,
  EXTRA_HEADERS_MAX,
  LOCK_MINUTES_DEFAULT,
  TELEGRAM_TOKEN_MAX
} from '../../shared/limits'
import { boundedText, oneLine } from '../../shared/validate'
import { newsFeedsFrom } from '../../shared/newsFeeds'
import { ONLINE_QUERY_MAX } from '../../shared/limits'
import { normalizePeers } from '../../shared/peers'
import { normalLockMinutes } from '../../shared/lock'
import { telegramIds } from '../../shared/telegram'
import { isModelStay } from '../../shared/modelStay'
import { DEFAULT_MODEL, LIMITS, type PersistedState, type Settings } from '../../shared/types'

/**
 * Accepts a Python path: an existing executable named python or python3 is preferred,
 * otherwise the previous path is kept.
 *
 * @param candidate - the proposed path
 * @param fallback - the previous one
 * @returns the first usable of the two, or the default location
 */
export function acceptedPython(candidate: string, fallback: string): string {
  const chosen = candidate.trim()
  const previous = fallback.trim()
  if (isPythonName(chosen) && existsSync(chosen)) return chosen
  if (isPythonName(previous) && existsSync(previous)) return previous
  if (isPythonName(chosen)) return chosen
  if (isPythonName(previous)) return previous
  return defaultPython()
}

/**
 * The settings of a fresh `dati.json`, also used to fill missing fields.
 *
 * @returns a new object each time
 */
export function defaultSettings(): Settings {
  return {
    ollamaUrl: 'http://127.0.0.1:11434',
    searxngUrl: '',
    defaultModel: DEFAULT_MODEL,
    numCtx: 16384,
    temperature: 0.4,
    modelStay: '30m',
    pythonPath: defaultPython(),
    maxResults: 5,
    deepSearch: false,
    autoSummary: true,
    think: false,
    planFirst: false,
    apriAllAvvio: false,
    quickShortcut: 'default',
    calendarOn: false,
    calendarWriteOn: false,
    codeRunOn: false,
    filesWriteOn: false,
    remindersOn: false,
    birthdaysOn: false,
    soloMac: false,
    richiediCodice: false,
    provider: 'ollama',
    openaiBaseUrl: '',
    apiKey: '',
    extraHeaders: '',
    calendarUrl: '',
    telegramOn: false,
    peers: [],
    lockOn: false,
    lockMinutes: LOCK_MINUTES_DEFAULT,
    lockOnSleep: false,
    telegramToken: '',
    telegramUsers: '',
    telegramAutomations: false,
    automationsPausedUntil: 0,
    waitForCharger: true,
    tagNames: {},
    morningPlace: '',
    morningNews: false,
    morningFeeds: [],
    devicePermissions: NO_PERMISSIONS,
    retentionDays: 30,
    keepVoiceNotes: false,
    autoCopyFolder: '',
    digestOra: '',
    nota: '',
    quaderni: [{ id: 'personale', nome: 'Personale', nota: '' }],
    quadernoId: 'personale',
    lingua: 'auto'
  }
}

/**
 * The state of a brand new installation. Only it starts with «forever», and the window asks
 * about it; its first project is named in the system's language.
 * ! Existing data without the field stays at the 30 days of `defaultSettings`: nothing
 * ! changes by itself.
 *
 * @returns an empty state, marked `daScegliere`
 */
export function freshData(): PersistedState {
  const settings = defaultSettings()
  // The first project is named in the system's language: «Automatica» is where a new installation starts.
  // * Only its name: the id stays `personale`, as in every copy made before.
  const system = app.getPreferredSystemLanguages()[0] ?? app.getLocale()
  const first = TESTI[linguaDa(settings.lingua, system)].projects.first
  const quaderni = settings.quaderni.map((notebook) =>
    notebook.id === 'personale' ? { ...notebook, nome: first } : notebook
  )
  return { settings: { ...settings, retentionDays: 0, quaderni }, conversations: [], activeId: null, daScegliere: true }
}

/** One day, in milliseconds. A tidy date further ahead than this is pulled back. */
const DAY_MS = 24 * 60 * 60 * 1000

/**
 * Keeps the moment the tidy was last offered.
 * ! A date far ahead would silence the monthly notice for good, so it is pulled back to tomorrow.
 *
 * @param value - what was stored or sent
 * @param now - the current moment, in milliseconds
 * @returns the field to copy, or nothing when there is no usable moment
 */
function keptTidyAt(value: unknown, now = Date.now()): { noteTidyAt?: number } {
  const tidyAt = Number(value)
  if (!Number.isFinite(tidyAt) || tidyAt <= 0) return {}
  return { noteTidyAt: Math.min(tidyAt, now + DAY_MS) }
}

/**
 * Keeps the note of a restore from a copy, until it is dismissed.
 *
 * @param value - what was stored or sent
 * @returns the field to copy, or nothing when there is no restore to tell
 */
function keptRestore(value: unknown): { restoredFrom?: string } {
  const valid = value === 'none' || (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value))
  return valid ? { restoredFrom: value } : {}
}

/**
 * Forces any input into valid settings: types, ranges, defaults.
 *
 * @param input - settings from disk or from a client
 * @returns a complete, safe object
 */
export function clampSettings(input: Partial<Settings> | undefined): Settings {
  const base = defaultSettings()
  const src = input || {}
  const numCtx = Number(src.numCtx ?? base.numCtx)
  const temperature = Number(src.temperature ?? base.temperature)
  const maxResults = Number(src.maxResults ?? base.maxResults)
  const retentionDays = Number(src.retentionDays ?? base.retentionDays)
  const calendarUrl = savedCalendarUrl(src.calendarUrl)
  // On a Mac the switch is the person's. Elsewhere the address is the switch.
  const calendarOn = process.platform === 'darwin' ? Boolean(src.calendarOn) : feedUrl(calendarUrl) !== null
  return {
    ollamaUrl: String(src.ollamaUrl || base.ollamaUrl).replace(/\/+$/, ''),
    searxngUrl: searxngAddress(src.searxngUrl),
    defaultModel: String(src.defaultModel || base.defaultModel),
    numCtx: Number.isFinite(numCtx)
      ? Math.min(LIMITS.numCtxMax, Math.max(LIMITS.numCtxMin, Math.round(numCtx)))
      : base.numCtx,
    temperature: Number.isFinite(temperature) ? Math.min(2, Math.max(0, temperature)) : base.temperature,
    modelStay: isModelStay(src.modelStay) ? src.modelStay : base.modelStay,
    pythonPath: acceptedPython(String(src.pythonPath || base.pythonPath), base.pythonPath),
    maxResults: Number.isFinite(maxResults)
      ? Math.min(LIMITS.maxResultsCap, Math.max(1, Math.round(maxResults)))
      : base.maxResults,
    deepSearch: Boolean(src.deepSearch),
    // On for whoever had Fioca before the switch existed.
    autoSummary: src.autoSummary !== false,
    think: Boolean(src.think),
    planFirst: Boolean(src.planFirst),
    apriAllAvvio: Boolean(src.apriAllAvvio),
    quickShortcut: isQuickShortcut(src.quickShortcut) ? src.quickShortcut : base.quickShortcut,
    calendarOn,
    calendarWriteOn: Boolean(src.calendarWriteOn),
    codeRunOn: Boolean(src.codeRunOn),
    filesWriteOn: Boolean(src.filesWriteOn),
    remindersOn: Boolean(src.remindersOn),
    birthdaysOn: src.birthdaysOn === true,
    soloMac: Boolean(src.soloMac),
    richiediCodice: Boolean(src.richiediCodice),
    provider: src.provider === 'openai' ? 'openai' : 'ollama',
    openaiBaseUrl: String(src.openaiBaseUrl || '').replace(/\/+$/, ''),
    apiKey: String(src.apiKey || '').trim(),
    extraHeaders: boundedText(src.extraHeaders, EXTRA_HEADERS_MAX),
    calendarUrl,
    telegramOn: Boolean(src.telegramOn),
    peers: normalizePeers(src.peers),
    lockOn: Boolean(src.lockOn),
    lockMinutes: normalLockMinutes(src.lockMinutes),
    lockOnSleep: Boolean(src.lockOnSleep),
    telegramToken: String(src.telegramToken || '')
      .trim()
      .slice(0, TELEGRAM_TOKEN_MAX),
    telegramAutomations: src.telegramAutomations === true,
    telegramUsers: telegramIds(String(src.telegramUsers || '')).join(','),
    waitForCharger: src.waitForCharger !== false,
    tagNames: tagNamesFrom(src.tagNames),
    morningPlace: oneLine(src.morningPlace, ONLINE_QUERY_MAX),
    morningNews: src.morningNews === true,
    morningFeeds: newsFeedsFrom(src.morningFeeds),
    devicePermissions: devicePermissionsFrom(src.devicePermissions),
    automationsPausedUntil: Number.isFinite(src.automationsPausedUntil)
      ? Math.min(Date.now() + AUTOMATION_PAUSE_MAX_MS, Math.max(0, Math.round(Number(src.automationsPausedUntil))))
      : 0,
    retentionDays: Number.isFinite(retentionDays)
      ? Math.min(365, Math.max(0, Math.round(retentionDays)))
      : base.retentionDays,
    keepVoiceNotes: src.keepVoiceNotes === true,
    autoCopyFolder: String(src.autoCopyFolder || '')
      .trim()
      .slice(0, AUTO_COPY_FOLDER_MAX),
    digestOra: VALID_TIME.test(String(src.digestOra || '')) ? String(src.digestOra) : '',
    lingua: linguaValida(src.lingua) ? src.lingua : base.lingua,
    ...keptTidyAt(src.noteTidyAt),
    ...keptRestore(src.restoredFrom),
    ...normalizeNotebooks({ quaderni: src.quaderni, quadernoId: src.quadernoId, nota: src.nota })
  }
}

import { NO_PERMISSIONS } from '../../shared/devices'
import { LOCK_MINUTES_DEFAULT } from '../../shared/limits'
import { DEFAULT_MODEL, type PersistedState } from '../../shared/types'

/** The state in memory. These values are placeholders until `loadStore` runs. */
export let data: PersistedState = {
  settings: {
    ollamaUrl: 'http://127.0.0.1:11434',
    searxngUrl: '',
    defaultModel: DEFAULT_MODEL,
    numCtx: 16384,
    temperature: 0.4,
    modelStay: '30m',
    pythonPath: '',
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
    tagNames: {},
    quadernoId: 'personale',
    lingua: 'auto'
  },
  conversations: [],
  activeId: null
}

/**
 * Replaces the whole state. The other modules read `data` and change its fields; only this
 * swaps it for another object.
 *
 * @param next - the new state
 */
export function setData(next: PersistedState): void {
  data = next
}

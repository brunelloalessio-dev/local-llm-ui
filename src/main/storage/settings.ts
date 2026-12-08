import { linguaValida } from '../../shared/lingue/index'
import { existsSync } from 'fs'
import { pythonDiPartenza } from '../percorsi'
import { isPythonName } from '../../shared/python'
import { normalizeNotebooks } from '../../shared/notebooks'
import { VALID_TIME } from '../../shared/digest'
import { DEFAULT_MODEL, LIMITS, type PersistedState, type Settings } from '../../shared/types'

/**
 * Accepts a Python path: an existing executable named python or python3 is preferred,
 * otherwise the previous path is kept.
 *
 * @param candidato - the proposed path
 * @param ripiego - the previous one
 * @returns the first usable of the two, or the default location
 */
export function pythonAccettato(candidato: string, ripiego: string): string {
  const scelto = candidato.trim()
  const precedente = ripiego.trim()
  if (isPythonName(scelto) && existsSync(scelto)) return scelto
  if (isPythonName(precedente) && existsSync(precedente)) return precedente
  if (isPythonName(scelto)) return scelto
  if (isPythonName(precedente)) return precedente
  return pythonDiPartenza()
}

/**
 * The settings of a fresh `dati.json`, also used to fill missing fields.
 *
 * @returns a new object each time
 */
export function defaultSettings(): Settings {
  return {
    ollamaUrl: 'http://127.0.0.1:11434',
    defaultModel: DEFAULT_MODEL,
    numCtx: 16384,
    temperature: 0.4,
    pythonPath: pythonDiPartenza(),
    maxResults: 5,
    think: false,
    apriAllAvvio: false,
    soloMac: false,
    richiediCodice: false,
    provider: 'ollama',
    openaiBaseUrl: '',
    apiKey: '',
    retentionDays: 30,
    digestOra: '',
    nota: '',
    quaderni: [{ id: 'personale', nome: 'Personale', nota: '' }],
    quadernoId: 'personale',
    lingua: 'auto'
  }
}

/**
 * The state of a brand new installation. Only it starts with «forever», and the window asks
 * about it.
 * ! Existing data without the field stays at the 30 days of `defaultSettings`: nothing
 * ! changes by itself.
 *
 * @returns an empty state, marked `daScegliere`
 */
export function datiNuovi(): PersistedState {
  return { settings: { ...defaultSettings(), retentionDays: 0 }, conversations: [], activeId: null, daScegliere: true }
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
  return {
    ollamaUrl: String(src.ollamaUrl || base.ollamaUrl).replace(/\/+$/, ''),
    defaultModel: String(src.defaultModel || base.defaultModel),
    numCtx: Number.isFinite(numCtx)
      ? Math.min(LIMITS.numCtxMax, Math.max(LIMITS.numCtxMin, Math.round(numCtx)))
      : base.numCtx,
    temperature: Number.isFinite(temperature) ? Math.min(2, Math.max(0, temperature)) : base.temperature,
    pythonPath: pythonAccettato(String(src.pythonPath || base.pythonPath), base.pythonPath),
    maxResults: Number.isFinite(maxResults)
      ? Math.min(LIMITS.maxResultsCap, Math.max(1, Math.round(maxResults)))
      : base.maxResults,
    think: Boolean(src.think),
    apriAllAvvio: Boolean(src.apriAllAvvio),
    soloMac: Boolean(src.soloMac),
    richiediCodice: Boolean(src.richiediCodice),
    provider: src.provider === 'openai' ? 'openai' : 'ollama',
    openaiBaseUrl: String(src.openaiBaseUrl || '').replace(/\/+$/, ''),
    apiKey: String(src.apiKey || '').trim(),
    retentionDays: Number.isFinite(retentionDays)
      ? Math.min(365, Math.max(0, Math.round(retentionDays)))
      : base.retentionDays,
    digestOra: VALID_TIME.test(String(src.digestOra || '')) ? String(src.digestOra) : '',
    lingua: linguaValida(src.lingua) ? src.lingua : base.lingua,
    ...normalizeNotebooks({ quaderni: src.quaderni, quadernoId: src.quadernoId, nota: src.nota })
  }
}

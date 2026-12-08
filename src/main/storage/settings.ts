import { linguaValida } from '../../shared/lingue/index'
import { existsSync } from 'fs'
import { pythonDiPartenza } from '../percorsi'
import { nomeDiPython } from '../../shared/python'
import { normalizzaQuaderni } from '../../shared/quaderni'
import { ORA_VALIDA } from '../../shared/digest'
import { DEFAULT_MODEL, LIMITS, type PersistedState, type Settings } from '../../shared/types'

/** Tiene un eseguibile che esiste e si chiama python o python3. Altrimenti resta il percorso di prima. */
export function pythonAccettato(candidato: string, ripiego: string): string {
  const scelto = candidato.trim()
  const precedente = ripiego.trim()
  if (nomeDiPython(scelto) && existsSync(scelto)) return scelto
  if (nomeDiPython(precedente) && existsSync(precedente)) return precedente
  if (nomeDiPython(scelto)) return scelto
  if (nomeDiPython(precedente)) return precedente
  return pythonDiPartenza()
}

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
 * Solo chi installa da zero parte da «per sempre», e la finestra glielo chiede. I dati già
 * esistenti senza il campo restano ai 30 giorni di `defaultSettings`: niente cambia da solo.
 */
export function datiNuovi(): PersistedState {
  return { settings: { ...defaultSettings(), retentionDays: 0 }, conversations: [], activeId: null, daScegliere: true }
}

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
    digestOra: ORA_VALIDA.test(String(src.digestOra || '')) ? String(src.digestOra) : '',
    lingua: linguaValida(src.lingua) ? src.lingua : base.lingua,
    ...normalizzaQuaderni({ quaderni: src.quaderni, quadernoId: src.quadernoId, nota: src.nota })
  }
}

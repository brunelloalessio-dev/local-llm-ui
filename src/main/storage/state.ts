import { DEFAULT_MODEL, type PersistedState } from '../../shared/types'

export let data: PersistedState = {
  settings: {
    ollamaUrl: 'http://127.0.0.1:11434',
    defaultModel: DEFAULT_MODEL,
    numCtx: 16384,
    temperature: 0.4,
    pythonPath: '',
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
  },
  conversations: [],
  activeId: null
}

/** The other modules read `data` and change its fields; only this replaces it whole. */
export function setData(next: PersistedState): void {
  data = next
}

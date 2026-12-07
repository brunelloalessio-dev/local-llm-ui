/**
 * Quello che arriva a un'operazione può venire dalla rete. Un valore della forma sbagliata si
 * ignora: non deve finire su disco, né essere scambiato per «rimetti come all'inizio».
 *
 * Qui si guarda solo la forma. Limiti e correzioni dei valori restano dove si salvano.
 */
import { ORA_VALIDA } from './digest'
import { MODES, type Mode, type Settings } from './types'

/** Il testo ricevuto, o vuoto se non è un testo o è troppo lungo per essere di Lume. */
export function testo(valore: unknown, max = 200): string {
  return typeof valore === 'string' && valore.length <= max ? valore : ''
}

export function modo(valore: unknown): Mode | undefined {
  return MODES.find((voce) => voce.id === valore)?.id
}

/** Il nome di un modello: con certi server è il percorso intero di un file. */
export const MODELLO_MAX = 1000

type Forma = (valore: unknown) => boolean

const scritta =
  (max = Infinity): Forma =>
  (valore) =>
    typeof valore === 'string' && valore.length <= max
const numero: Forma = (valore) => Number.isFinite(valore)
const siNo: Forma = (valore) => typeof valore === 'boolean'

/** Un quaderno che non si legge conterebbe come eliminato, file compreso: vanno bene tutti, o nessuno. */
const quaderni: Forma = (valore) =>
  Array.isArray(valore) &&
  valore.length > 0 &&
  valore.every((riga: Record<string, unknown> | null) => {
    if (!riga || typeof riga !== 'object' || !testo(riga.id, 80).trim()) return false
    return ['nome', 'nota', 'consegna', 'fonti'].every((campo) => riga[campo] == null || typeof riga[campo] === 'string')
  })

/** Ogni impostazione ha la sua riga: se ne nasce una nuova, il controllo dei tipi la chiede. */
const FORME: Record<keyof Settings, Forma> = {
  ollamaUrl: scritta(2000),
  defaultModel: scritta(MODELLO_MAX),
  numCtx: numero,
  temperature: numero,
  pythonPath: scritta(4096),
  maxResults: numero,
  think: siNo,
  apriAllAvvio: siNo,
  soloMac: siNo,
  richiediCodice: siNo,
  provider: (valore) => valore === 'ollama' || valore === 'openai',
  openaiBaseUrl: scritta(2000),
  apiKey: scritta(10_000),
  retentionDays: numero,
  digestOra: (valore) => valore === '' || (typeof valore === 'string' && ORA_VALIDA.test(valore)),
  nota: scritta(),
  quaderni,
  quadernoId: scritta(80)
}

/** Solo le impostazioni che esistono e hanno la forma giusta. Le altre restano come sono. */
export function impostazioniRicevute(corpo: Record<string, unknown>): Partial<Settings> {
  const buone = Object.fromEntries(
    Object.entries(FORME)
      .filter(([campo, vaBene]) => Object.hasOwn(corpo, campo) && vaBene(corpo[campo]))
      .map(([campo]) => [campo, corpo[campo]])
  ) as Partial<Settings>
  // La nota accompagna i quaderni: rimasta sola, finirebbe in quello attivo.
  if (corpo.quaderni !== undefined && !buone.quaderni) delete buone.nota
  return buone
}

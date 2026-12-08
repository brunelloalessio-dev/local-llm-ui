/**
 * Quello che arriva a un'operazione può venire dalla rete. Un valore della forma sbagliata si
 * ignora: non deve finire su disco, né essere scambiato per «rimetti come all'inizio».
 *
 * Qui si guarda solo la forma. Limiti e correzioni dei valori restano dove si salvano.
 */
import { linguaValida } from './lingue/index'
import { ORA_VALIDA } from './digest'
import { MODES, type ChatStart, type Documento, type Mode, type Settings, type Versione } from './types'

/** Il testo ricevuto, o vuoto se non è un testo o è troppo lungo per essere di Fioca. */
export function testo(valore: unknown, max = 200): string {
  return typeof valore === 'string' && valore.length <= max ? valore : ''
}

export function modo(valore: unknown): Mode | undefined {
  return MODES.find((voce) => voce.id === valore)?.id
}

/** Il nome di un modello: con certi server è il percorso intero di un file. */
export const MODELLO_MAX = 1000

const oggetto = (valore: unknown): valore is Record<string, unknown> => Boolean(valore) && typeof valore === 'object'

const documento = (valore: unknown): valore is Documento =>
  oggetto(valore) && typeof valore.nome === 'string' && typeof valore.testo === 'string'

/**
 * La richiesta di una risposta arrivata dalla rete. Null: non è di Fioca e non va salvata, perché
 * un modello che non è un testo farebbe cadere l'interfaccia ovunque si apra quella chat.
 */
export function richiestaChat(valore: unknown): ChatStart | null {
  if (!oggetto(valore)) return null
  const conversationId = testo(valore.conversationId, 80)
  const userId = testo(valore.userId, 80)
  const assistantId = testo(valore.assistantId, 80)
  const mode = modo(valore.mode)
  const { text, model, image, documenti, versioni } = valore
  if (!conversationId || !userId || !assistantId || !mode) return null
  if (typeof text !== 'string' || typeof model !== 'string' || model.length > MODELLO_MAX) return null
  return {
    conversationId,
    userId,
    assistantId,
    text,
    mode,
    model,
    webSearch: valore.webSearch === true,
    image: typeof image === 'string' ? image : undefined,
    documento: documento(valore.documento) ? valore.documento : undefined,
    documenti: Array.isArray(documenti) ? documenti.filter(documento) : undefined,
    // Il resto di ogni versione lo ripulisce chi risponde.
    versioni: Array.isArray(versioni) ? (versioni.filter(oggetto) as Versione[]) : undefined
  }
}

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
  quadernoId: scritta(80),
  lingua: linguaValida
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

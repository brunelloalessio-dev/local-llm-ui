/**
 * What reaches an operation may come from the network. A value of the wrong shape is
 * ignored: it must not end up on disk, nor be mistaken for «reset to the start».
 *
 * ! Only the shape is checked here. Limits and corrections of values stay where they are saved.
 */
import { linguaValida } from './lingue/index'
import { ORA_VALIDA } from './digest'
import { MODES, type ChatStart, type Documento, type Mode, type Settings, type Versione } from './types'

/**
 * The received text, or empty if it is not text or too long to be Fioca's.
 *
 * @param valore Anything.
 * @param max Longest accepted; longer is refused, not cut.
 */
export function testo(valore: unknown, max = 200): string {
  return typeof valore === 'string' && valore.length <= max ? valore : ''
}

/** The mode, if it is one of ours. */
export function modo(valore: unknown): Mode | undefined {
  return MODES.find((voce) => voce.id === valore)?.id
}

/** A model name: with some servers it is the whole path of a file. */
export const MODELLO_MAX = 1000

/** True for anything whose fields can be read. */
const oggetto = (valore: unknown): valore is Record<string, unknown> => Boolean(valore) && typeof valore === 'object'

/** True if it has the two texts a document needs. */
const documento = (valore: unknown): valore is Documento =>
  oggetto(valore) && typeof valore.nome === 'string' && typeof valore.testo === 'string'

/**
 * The request for an answer that came from the network.
 *
 * @param valore The received body.
 * @returns The request, or null: it is not from Fioca and must not be saved, because a
 * model that is not text would crash the interface wherever that chat is opened.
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
    // The rest of each version is cleaned by whoever answers.
    versioni: Array.isArray(versioni) ? (versioni.filter(oggetto) as Versione[]) : undefined
  }
}

/** A check on the shape of one value. */
type Forma = (valore: unknown) => boolean

/** Check for a string no longer than `max`. */
const scritta =
  (max = Infinity): Forma =>
  (valore) =>
    typeof valore === 'string' && valore.length <= max
/** Check for a finite number. */
const numero: Forma = (valore) => Number.isFinite(valore)
/** Check for a boolean. */
const siNo: Forma = (valore) => typeof valore === 'boolean'

/** An unreadable project would count as deleted, file included: all of them are fine, or none. */
const quaderni: Forma = (valore) =>
  Array.isArray(valore) &&
  valore.length > 0 &&
  valore.every((riga: Record<string, unknown> | null) => {
    if (!riga || typeof riga !== 'object' || !testo(riga.id, 80).trim()) return false
    return ['nome', 'nota', 'consegna', 'fonti'].every((campo) => riga[campo] == null || typeof riga[campo] === 'string')
  })

/** Every setting has its row: if a new one appears, the type check asks for it. */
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

/**
 * Only the settings that exist and have the right shape. The others stay as they are.
 *
 * @param corpo The received body.
 * @returns The settings that can be saved.
 */
export function impostazioniRicevute(corpo: Record<string, unknown>): Partial<Settings> {
  const buone = Object.fromEntries(
    Object.entries(FORME)
      .filter(([campo, vaBene]) => Object.hasOwn(corpo, campo) && vaBene(corpo[campo]))
      .map(([campo]) => [campo, corpo[campo]])
  ) as Partial<Settings>
  // The note goes with the projects: left alone, it would end up in the active one.
  if (corpo.quaderni !== undefined && !buone.quaderni) delete buone.nota
  return buone
}

/**
 * Fioca's operations, with their shape. The window sends them over IPC and the other
 * devices over HTTP: preload and client build them from this table.
 *
 * A new operation needs three things: its signature in LumeApi (types.ts), a row here
 * and the code in main/service.ts.
 *
 * ! The paths stay as they are: the public page and the icons already installed use them.
 */
import type { LumeApi } from './types'

/** Body of a request: named values. */
export type Body = Record<string, unknown>

/** One row of the table. */
export type Operation = {
  metodo: 'GET' | 'POST'
  percorso: string
  /** From the LumeApi arguments to the request body. */
  corpo: (...args: unknown[]) => Body
  /** How long the phone waits for the answer, when longer than usual. */
  attesa?: number
}

/** Body for operations without arguments. */
const nothing = (): Body => ({})
/** Body for operations whose only argument already is an object. */
const asBody = (value: unknown): Body => (value && typeof value === 'object' ? (value as Body) : {})
/**
 * Body builder that gives each positional argument its name.
 *
 * @param names Field names, in the order of the arguments.
 * @example fields('id', 'title')('a1', 'Spesa') // { id: 'a1', title: 'Spesa' }
 */
const fields =
  (...names: string[]) =>
  (...args: unknown[]): Body =>
    Object.fromEntries(names.map((name, index) => [name, args[index]]))

/** ! Keys and paths travel over the network: they must not be renamed. */
export const OPERATIONS = {
  getState: { metodo: 'GET', percorso: '/api/state', corpo: nothing },
  ollamaStatus: { metodo: 'GET', percorso: '/api/status', corpo: nothing },
  unloadModel: { metodo: 'POST', percorso: '/api/unload', corpo: fields('model') },
  scaldaModello: { metodo: 'POST', percorso: '/api/warm', corpo: fields('model'), attesa: 200_000 },
  saveSettings: { metodo: 'POST', percorso: '/api/settings', corpo: asBody },
  createConversation: { metodo: 'POST', percorso: '/api/conversations', corpo: fields('quadernoId') },
  chiedi: { metodo: 'POST', percorso: '/api/chiedi', corpo: fields('text'), attesa: 900_000 },
  renameConversation: { metodo: 'POST', percorso: '/api/conversations/rename', corpo: fields('id', 'title') },
  deleteConversation: { metodo: 'POST', percorso: '/api/conversations/delete', corpo: fields('id') },
  leggiCestino: { metodo: 'GET', percorso: '/api/cestino', corpo: nothing },
  eliminaDalCestino: { metodo: 'POST', percorso: '/api/cestino/elimina', corpo: fields('id') },
  svuotaCestino: { metodo: 'POST', percorso: '/api/cestino/svuota', corpo: nothing },
  ripristinaConversazione: { metodo: 'POST', percorso: '/api/conversations/ripristina', corpo: fields('id') },
  fissaConversazione: { metodo: 'POST', percorso: '/api/conversations/fissa', corpo: fields('id', 'fissata') },
  cancellaChat: { metodo: 'POST', percorso: '/api/conversations/cancella', corpo: fields('id') },
  unisciChat: { metodo: 'POST', percorso: '/api/conversations/unisci', corpo: fields('id', 'sourceId') },
  chiediAMargine: { metodo: 'POST', percorso: '/api/conversations/margine', corpo: fields('id', 'messageId') },
  apriMargine: { metodo: 'POST', percorso: '/api/conversations/margine-pannello', corpo: fields('id', 'messageId') },
  tieniMargine: { metodo: 'POST', percorso: '/api/conversations/tieni-margine', corpo: fields('id') },
  diramaChat: { metodo: 'POST', percorso: '/api/conversations/dirama', corpo: fields('id', 'messageId') },
  rinominaProgetto: { metodo: 'POST', percorso: '/api/progetti/rinomina', corpo: fields('id', 'name') },
  eliminaProgetto: { metodo: 'POST', percorso: '/api/progetti/elimina', corpo: fields('id', 'withChats') },
  rewindLastTurn: { metodo: 'POST', percorso: '/api/conversations/rewind', corpo: fields('id') },
  compattaChat: { metodo: 'POST', percorso: '/api/conversations/compatta', corpo: fields('id'), attesa: 900_000 },
  continuaDaQui: {
    metodo: 'POST',
    percorso: '/api/conversations/continua',
    corpo: fields('id', 'messageId'),
    attesa: 900_000
  },
  estraiDecisioni: { metodo: 'POST', percorso: '/api/conversations/decisioni', corpo: fields('id'), attesa: 300_000 },
  decidiMemoria: {
    metodo: 'POST',
    percorso: '/api/conversations/memoria',
    corpo: fields('conversationId', 'messageId', 'tieni')
  },
  valutaRisposta: {
    metodo: 'POST',
    percorso: '/api/conversations/valuta',
    corpo: fields('conversationId', 'messageId', 'vote', 'reason')
  },
  tieniVersione: {
    metodo: 'POST',
    percorso: '/api/conversations/versione',
    corpo: fields('conversationId', 'messageId', 'index')
  },
  rifaiPezzo: {
    metodo: 'POST',
    percorso: '/api/conversations/pezzo',
    corpo: fields('conversationId', 'messageId', 'passage'),
    attesa: 300_000
  },
  segnaMessaggio: {
    metodo: 'POST',
    percorso: '/api/conversations/segnalibro',
    corpo: fields('conversationId', 'messageId', 'starred')
  },
  propostePulizia: { metodo: 'POST', percorso: '/api/memoria/pulizia', corpo: nothing, attesa: 300_000 },
  decidiAutomazione: {
    metodo: 'POST',
    percorso: '/api/conversations/automazione',
    corpo: fields('conversationId', 'messageId', 'scelta')
  },
  decidiPiano: {
    metodo: 'POST',
    percorso: '/api/conversations/piano',
    corpo: fields('conversationId', 'messageId', 'scelta')
  },
  annullaTimer: {
    metodo: 'POST',
    percorso: '/api/conversations/timer',
    corpo: fields('conversationId', 'messageId')
  },
  avviaTimer: {
    metodo: 'POST',
    percorso: '/api/conversations/timer/avvia',
    corpo: fields('conversationId', 'minutes', 'text')
  },
  decidiEvento: {
    metodo: 'POST',
    percorso: '/api/conversations/evento',
    corpo: fields('conversationId', 'messageId', 'scelta', 'repeat', 'alert', 'calendarId', 'events', 'kind')
  },
  decidiRevisione: {
    metodo: 'POST',
    percorso: '/api/conversations/revisione',
    corpo: fields('conversationId', 'messageId', 'indice', 'scelta')
  },
  carteDiOggi: { metodo: 'GET', percorso: '/api/studio/oggi', corpo: nothing },
  dataEsame: { metodo: 'POST', percorso: '/api/studio/esame', corpo: fields('conversationId', 'giorno') },
  rispondiCarta: {
    metodo: 'POST',
    percorso: '/api/studio/rispondi',
    corpo: fields('conversationId', 'messageId', 'indice', 'saputa')
  },
  segnaStudio: {
    metodo: 'POST',
    percorso: '/api/conversations/studio',
    corpo: fields('conversationId', 'messageId', 'mancate', 'sbagliata')
  },
  decidiLista: {
    metodo: 'POST',
    percorso: '/api/conversations/lista',
    corpo: fields('conversationId', 'messageId', 'scelta')
  },
  decidiGaranzia: {
    metodo: 'POST',
    percorso: '/api/conversations/warranty',
    corpo: fields('conversationId', 'messageId', 'purchase')
  },
  decidiCarta: {
    metodo: 'POST',
    percorso: '/api/conversations/paper',
    corpo: fields('conversationId', 'messageId', 'decision')
  },
  decidiVerbale: {
    metodo: 'POST',
    percorso: '/api/conversations/minutes',
    corpo: fields('conversationId', 'messageId', 'decision')
  },
  decidiTutto: {
    metodo: 'POST',
    percorso: '/api/conversations/bundle',
    corpo: fields('conversationId', 'messageId', 'decision')
  },
  ricordaRisposta: {
    metodo: 'POST',
    percorso: '/api/conversations/remind',
    corpo: fields('conversationId', 'messageId', 'reminder')
  },
  spuntaLista: { metodo: 'POST', percorso: '/api/liste/spunta', corpo: fields('listId', 'itemId', 'fatto') },
  aggiungiLista: { metodo: 'POST', percorso: '/api/liste/aggiungi', corpo: fields('nome', 'testo') },
  mettiInLista: { metodo: 'POST', percorso: '/api/liste/metti', corpo: fields('nome', 'cose', 'instead') },
  rimettiLista: { metodo: 'POST', percorso: '/api/liste/rimetti', corpo: fields('listId') },
  togliFatteLista: { metodo: 'POST', percorso: '/api/liste/togli-fatte', corpo: fields('listId') },
  traduciFrase: {
    metodo: 'POST',
    percorso: '/api/traduci',
    corpo: fields('text', 'from', 'to'),
    attesa: 150_000
  },
  leggiRaccolta: { metodo: 'GET', percorso: '/api/raccolta', corpo: nothing },
  apriTenuta: { metodo: 'POST', percorso: '/api/raccolta/apri', corpo: fields('id') },
  tieni: { metodo: 'POST', percorso: '/api/raccolta/tieni', corpo: asBody },
  salvaTenuta: { metodo: 'POST', percorso: '/api/raccolta/salva', corpo: fields('id', 'grid', 'doubts') },
  salvaTesto: { metodo: 'POST', percorso: '/api/raccolta/testo', corpo: asBody },
  rinominaTenuta: { metodo: 'POST', percorso: '/api/raccolta/rinomina', corpo: fields('id', 'name') },
  togliTenuta: { metodo: 'POST', percorso: '/api/raccolta/togli', corpo: fields('id') },
  riordina: { metodo: 'POST', percorso: '/api/riordina', corpo: fields('kind', 'ids', 'listId') },
  leggiRepo: { metodo: 'GET', percorso: '/api/coding/repo', corpo: nothing },
  creaChatCoding: { metodo: 'POST', percorso: '/api/coding/chat', corpo: fields('repoId') },
  cambiaRamo: { metodo: 'POST', percorso: '/api/coding/ramo', corpo: fields('repoId', 'ramo') },
  nuovoRamo: { metodo: 'POST', percorso: '/api/coding/nuovo-ramo', corpo: fields('repoId', 'ramo') },
  creaWorktree: { metodo: 'POST', percorso: '/api/coding/worktree', corpo: fields('repoId', 'da', 'ramo') },
  rimuoviWorktree: { metodo: 'POST', percorso: '/api/coding/worktree/rimuovi', corpo: fields('repoId') },
  decidiCoding: {
    metodo: 'POST',
    percorso: '/api/coding/decidi',
    corpo: fields('conversationId', 'askId', 'scelta')
  },
  livelloCoding: { metodo: 'POST', percorso: '/api/coding/livello', corpo: fields('conversationId', 'livello') },
  annullaCoding: { metodo: 'POST', percorso: '/api/coding/annulla', corpo: fields('conversationId', 'actionId') },
  tornaCoding: { metodo: 'POST', percorso: '/api/coding/torna', corpo: fields('conversationId', 'actionId') },
  modificheCoding: { metodo: 'POST', percorso: '/api/coding/modifiche', corpo: fields('conversationId') },
  rileggiModifiche: {
    metodo: 'POST',
    percorso: '/api/coding/rileggi',
    corpo: fields('conversationId'),
    attesa: 900_000
  },
  annullaFileCoding: { metodo: 'POST', percorso: '/api/coding/annulla-file', corpo: fields('conversationId', 'path') },
  creaChatTemporanea: { metodo: 'POST', percorso: '/api/conversations/temporanea', corpo: nothing },
  setActive: { metodo: 'POST', percorso: '/api/conversations/active', corpo: fields('id') },
  patchConversation: {
    metodo: 'POST',
    percorso: '/api/conversations/patch',
    corpo: (id: unknown, patch: unknown) => ({ ...asBody(patch), id })
  },
  leggiRegistroErrori: { metodo: 'GET', percorso: '/api/errori', corpo: nothing },
  svuotaRegistroErrori: { metodo: 'POST', percorso: '/api/errori/svuota', corpo: nothing },
  cercaPerSignificato: { metodo: 'POST', percorso: '/api/cerca-significato', corpo: fields('query'), attesa: 120_000 },
  leggiSalute: { metodo: 'GET', percorso: '/api/salute', corpo: nothing },
  leggiAnno: { metodo: 'GET', percorso: '/api/anno', corpo: nothing },
  leggiUso: { metodo: 'GET', percorso: '/api/uso', corpo: nothing },
  azzeraUso: { metodo: 'POST', percorso: '/api/uso/azzera', corpo: nothing },
  leggiArchivio: { metodo: 'GET', percorso: '/api/archivio', corpo: nothing },
  importaArchivio: { metodo: 'POST', percorso: '/api/archivio', corpo: asBody },
  apriQuaderno: { metodo: 'POST', percorso: '/api/quaderni/apri', corpo: fields('id') },
  documentiProgetti: { metodo: 'GET', percorso: '/api/project-documents', corpo: nothing },
  aggiungiFotoDocumento: {
    metodo: 'POST',
    percorso: '/api/project-documents/photo',
    corpo: fields('projectId', 'photos'),
    attesa: 90_000
  },
  trascriviVocale: {
    metodo: 'POST',
    percorso: '/api/voice-notes',
    corpo: fields('audio', 'extension', 'locale'),
    attesa: 900_000
  },
  pdfLettera: { metodo: 'POST', percorso: '/api/letter/pdf', corpo: fields('letter', 'signature'), attesa: 60_000 },
  salvaAutomazione: { metodo: 'POST', percorso: '/api/automazioni', corpo: asBody },
  eliminaAutomazione: { metodo: 'POST', percorso: '/api/automazioni/elimina', corpo: fields('id') },
  provaAutomazione: { metodo: 'POST', percorso: '/api/automazioni/prova', corpo: fields('id') },
  vistaAutomazione: { metodo: 'POST', percorso: '/api/automazioni/vista', corpo: fields('id') },
  salvaPrompt: { metodo: 'POST', percorso: '/api/prompt', corpo: asBody },
  eliminaPrompt: { metodo: 'POST', percorso: '/api/prompt/elimina', corpo: fields('id') }
} satisfies Record<string, Operation>

/** Name of any operation in the table. */
export type OperationName = keyof typeof OPERATIONS

/** The type check fails here if a row has no signature in LumeApi. */
// ! Exported on purpose: the export is what stops the linter from calling it unused. Do not remove.
export const OPERATIONS_DECLARED: OperationName extends keyof LumeApi ? true : never = true

/** All the names, for those who build one function per operation. */
export const OPERATION_NAMES = Object.keys(OPERATIONS) as OperationName[]

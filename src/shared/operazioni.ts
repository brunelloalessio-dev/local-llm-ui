/**
 * Fioca's operations, with their shape. The window sends them over IPC and the other
 * devices over HTTP: preload and client build them from this table.
 *
 * A new operation needs three things: its signature in LumeApi (types.ts), a row here
 * and the code in main/servizio.ts.
 *
 * ! The paths stay as they are: the public page and the icons already installed use them.
 */
import type { LumeApi } from './types'

/** Body of a request: named values. */
export type Corpo = Record<string, unknown>

/** One row of the table. */
export type Operazione = {
  metodo: 'GET' | 'POST'
  percorso: string
  /** From the LumeApi arguments to the request body. */
  corpo: (...argomenti: unknown[]) => Corpo
  /** How long the phone waits for the answer, when longer than usual. */
  attesa?: number
}

/** Body for operations without arguments. */
const niente = (): Corpo => ({})
/** Body for operations whose only argument already is an object. */
const oggetto = (valore: unknown): Corpo => (valore && typeof valore === 'object' ? (valore as Corpo) : {})
/**
 * Body builder that gives each positional argument its name.
 *
 * @param nomi Field names, in the order of the arguments.
 * @example campi('id', 'title')('a1', 'Spesa') // { id: 'a1', title: 'Spesa' }
 */
const campi =
  (...nomi: string[]) =>
  (...argomenti: unknown[]): Corpo =>
    Object.fromEntries(nomi.map((nome, indice) => [nome, argomenti[indice]]))

/** ! Keys and paths travel over the network: they must not be renamed. */
export const OPERAZIONI = {
  getState: { metodo: 'GET', percorso: '/api/state', corpo: niente },
  ollamaStatus: { metodo: 'GET', percorso: '/api/status', corpo: niente },
  unloadModel: { metodo: 'POST', percorso: '/api/unload', corpo: campi('model') },
  saveSettings: { metodo: 'POST', percorso: '/api/settings', corpo: oggetto },
  createConversation: { metodo: 'POST', percorso: '/api/conversations', corpo: campi('quadernoId') },
  renameConversation: { metodo: 'POST', percorso: '/api/conversations/rename', corpo: campi('id', 'title') },
  deleteConversation: { metodo: 'POST', percorso: '/api/conversations/delete', corpo: campi('id') },
  ripristinaConversazione: { metodo: 'POST', percorso: '/api/conversations/ripristina', corpo: campi('id') },
  fissaConversazione: { metodo: 'POST', percorso: '/api/conversations/fissa', corpo: campi('id', 'fissata') },
  rewindLastTurn: { metodo: 'POST', percorso: '/api/conversations/rewind', corpo: campi('id') },
  compattaChat: { metodo: 'POST', percorso: '/api/conversations/compatta', corpo: campi('id'), attesa: 900_000 },
  decidiMemoria: {
    metodo: 'POST',
    percorso: '/api/conversations/memoria',
    corpo: campi('conversationId', 'messageId', 'tieni')
  },
  setActive: { metodo: 'POST', percorso: '/api/conversations/active', corpo: campi('id') },
  patchConversation: {
    metodo: 'POST',
    percorso: '/api/conversations/patch',
    corpo: (id: unknown, patch: unknown) => ({ ...oggetto(patch), id })
  },
  leggiArchivio: { metodo: 'GET', percorso: '/api/archivio', corpo: niente },
  importaArchivio: { metodo: 'POST', percorso: '/api/archivio', corpo: oggetto },
  apriQuaderno: { metodo: 'POST', percorso: '/api/quaderni/apri', corpo: campi('id') },
  salvaAutomazione: { metodo: 'POST', percorso: '/api/automazioni', corpo: oggetto },
  eliminaAutomazione: { metodo: 'POST', percorso: '/api/automazioni/elimina', corpo: campi('id') },
  provaAutomazione: { metodo: 'POST', percorso: '/api/automazioni/prova', corpo: campi('id') }
} satisfies Record<string, Operazione>

/** Name of any operation in the table. */
export type NomeOperazione = keyof typeof OPERAZIONI

/** The type check fails here if a row has no signature in LumeApi. */
export const OPERAZIONI_DICHIARATE: NomeOperazione extends keyof LumeApi ? true : never = true

/** All the names, for those who build one function per operation. */
export const NOMI_OPERAZIONI = Object.keys(OPERAZIONI) as NomeOperazione[]

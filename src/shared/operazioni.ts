/**
 * Le operazioni di Fioca, con la loro forma. La finestra le manda via IPC e gli
 * altri dispositivi via HTTP: preload e client le costruiscono da questa tabella.
 *
 * Un'operazione nuova vuole tre cose: la firma in LumeApi (types.ts), una riga
 * qui e il codice in main/servizio.ts.
 *
 * I percorsi restano questi: la pagina pubblica e le icone già installate li usano.
 */
import type { LumeApi } from './types'

export type Corpo = Record<string, unknown>

export type Operazione = {
  metodo: 'GET' | 'POST'
  percorso: string
  /** Dagli argomenti di LumeApi al corpo della richiesta. */
  corpo: (...argomenti: unknown[]) => Corpo
  /** Quanto il telefono aspetta la risposta, se più del solito. */
  attesa?: number
}

const niente = (): Corpo => ({})
const oggetto = (valore: unknown): Corpo => (valore && typeof valore === 'object' ? (valore as Corpo) : {})
const campi =
  (...nomi: string[]) =>
  (...argomenti: unknown[]): Corpo =>
    Object.fromEntries(nomi.map((nome, indice) => [nome, argomenti[indice]]))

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

export type NomeOperazione = keyof typeof OPERAZIONI

/** Si ferma qui il controllo dei tipi se una riga non ha la sua firma in LumeApi. */
export const OPERAZIONI_DICHIARATE: NomeOperazione extends keyof LumeApi ? true : never = true

export const NOMI_OPERAZIONI = Object.keys(OPERAZIONI) as NomeOperazione[]

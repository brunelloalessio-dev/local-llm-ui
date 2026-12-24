import type { OperationName } from '../shared/operations'
import { publish } from './eventStream'
import { archiveOps } from './service/archiveOps'
import { automationOps } from './service/automationOps'
import { chatOps } from './service/chatOps'
import { codingOps } from './service/codingOps'
import { keptOps } from './service/keptOps'
import { type Handler } from './service/common'
import { settingsOps } from './service/settingsOps'

export { snapshot } from './service/common'

/** After these the other screens reload. Not setActive: each one looks at the chat it likes. */
const MUTATING: OperationName[] = [
  'saveSettings',
  'createConversation',
  'creaChatTemporanea',
  'chiedi',
  'renameConversation',
  'deleteConversation',
  'ripristinaConversazione',
  'fissaConversazione',
  'diramaChat',
  'chiediAMargine',
  'apriMargine',
  'tieniMargine',
  'rewindLastTurn',
  'rinominaProgetto',
  'eliminaProgetto',
  'compattaChat',
  'continuaDaQui',
  'estraiDecisioni',
  'decidiMemoria',
  'valutaRisposta',
  'segnaMessaggio',
  'tieniVersione',
  'rifaiPezzo',
  'decidiAutomazione',
  'decidiEvento',
  'decidiRevisione',
  'rispondiCarta',
  'dataEsame',
  'segnaStudio',
  'decidiLista',
  'decidiGaranzia',
  'decidiCarta',
  'decidiVerbale',
  'decidiTutto',
  'spuntaLista',
  'aggiungiLista',
  'mettiInLista',
  'togliFatteLista',
  'rimettiLista',
  'riordina',
  'aggiungiFotoDocumento',
  'annullaTimer',
  'avviaTimer',
  'decidiPiano',
  'patchConversation',
  'importaArchivio',
  'salvaAutomazione',
  'eliminaAutomazione',
  'provaAutomazione',
  'vistaAutomazione',
  'salvaPrompt',
  'eliminaPrompt',
  'creaChatCoding',
  'cambiaRamo',
  'nuovoRamo',
  'creaWorktree',
  'rimuoviWorktree',
  'livelloCoding',
  'annullaCoding',
  'tornaCoding',
  'annullaFileCoding'
]

/**
 * Wraps an operation so that the other screens are told to reload once it is done.
 *
 * @param run - the operation
 * @returns the wrapped one; for a promise it notifies when it settles
 */
function notifying(run: Handler): Handler {
  /** Tells every screen to reload. */
  const notify = () => publish({ type: 'cambiato' })
  return (body, caller) => {
    const result = run(body, caller)
    if (result instanceof Promise) return result.finally(notify)
    notify()
    return result
  }
}

/**
 * Builds the operations that the window and the network server share.
 * Everything in `body` comes from outside and is checked before use.
 *
 * @param afterSettings - called after the settings are saved
 * @returns the operations by name
 */
export function createService(afterSettings: () => void): Record<OperationName, Handler> {
  // The groups only cover the names of OperationName; the type is checked by the tests.
  const operations = {
    ...settingsOps(afterSettings),
    ...chatOps(),
    ...archiveOps(),
    ...automationOps(),
    ...codingOps(),
    ...keptOps()
  } as Record<OperationName, Handler>
  for (const name of MUTATING) operations[name] = notifying(operations[name])
  return operations
}

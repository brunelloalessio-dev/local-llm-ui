import { shell } from 'electron'
import { addressesForOthers } from '../shared/modelLocation'
import type { Corpo, NomeOperazione } from '../shared/operazioni'
import { receivedSettings, MODEL_NAME_MAX, knownMode, boundedText } from '../shared/requests'
import type { Settings } from '../shared/types'
import { provaOra } from './automazioni'
import { iscriviAllAvvio } from './avvio'
import { compattaConversazione, OCCUPATO, rispostaInCorso, stopChat } from './chat'
import { pubblica } from './flusso'
import { ollamaStatus, unloadModel } from './ollama'
import {
  allineaQuaderni,
  createConversation,
  decidiMemoria,
  deleteConversation,
  eliminaAutomazione,
  esportaArchivio,
  fileQuaderno,
  fissaConversazione,
  getAutomazioni,
  getConversation,
  getSettings,
  getState,
  importaArchivio,
  renameConversation,
  rewindLastTurn,
  ripristinaConversazione,
  salvaAutomazione,
  saveConversation,
  setActive,
  sortedConversations,
  updateSettings
} from './store'

/** Who is asking: the window on the computer, or another device. */
export type Chiamante = { remoto: boolean }

/** These cannot be changed from another device. */
// ! `retentionDays` is here because writing 1 from outside would wipe the chats at the next start.
export const CAMPI_SOLO_MAC = [
  'pythonPath',
  'ollamaUrl',
  'provider',
  'openaiBaseUrl',
  'apiKey',
  'apriAllAvvio',
  'retentionDays'
] as const

/**
 * The state as sent to a client.
 *
 * @param chi - who is asking
 * @returns settings, chats, automations and the reply in progress
 */
export function fotografia(chi: Chiamante) {
  allineaQuaderni()
  const state = getState()
  const { apiKey, ...senzaChiave } = state.settings
  // ! API key, Python path and model address never go out to the other devices.
  const perGliAltri = { ...senzaChiave, pythonPath: '', ...addressesForOthers(state.settings) }
  return {
    settings: (chi.remoto ? perGliAltri : state.settings) as Settings,
    conversations: sortedConversations(),
    activeId: state.activeId,
    automazioni: getAutomazioni(),
    inCorso: rispostaInCorso()
  }
}

/** A request that runs by itself is decided by whoever is at the computer, or has the code. */
const automazioniChiuse = (chi: Chiamante): boolean => chi.remoto && !getSettings().richiediCodice
const SOLO_CON_CODICE = 'Dal telefono le automazioni si cambiano solo con il codice d’accesso acceso.'

/** One operation: receives the request body and the caller. */
type Esecuzione = (corpo: Corpo, chi: Chiamante) => unknown

/** After these the other screens reload. Not setActive: each one looks at the chat it likes. */
const CAMBIANO: NomeOperazione[] = [
  'saveSettings',
  'createConversation',
  'renameConversation',
  'deleteConversation',
  'ripristinaConversazione',
  'fissaConversazione',
  'rewindLastTurn',
  'compattaChat',
  'decidiMemoria',
  'patchConversation',
  'importaArchivio',
  'salvaAutomazione',
  'eliminaAutomazione',
  'provaAutomazione'
]

/**
 * Wraps an operation so that the other screens are told to reload once it is done.
 *
 * @param esegui - the operation
 * @returns the wrapped one; for a promise it notifies when it settles
 */
function avvisando(esegui: Esecuzione): Esecuzione {
  /** Tells every screen to reload. */
  const avvisa = () => pubblica({ type: 'cambiato' })
  return (corpo, chi) => {
    const esito = esegui(corpo, chi)
    if (esito instanceof Promise) return esito.finally(avvisa)
    avvisa()
    return esito
  }
}

/**
 * Builds the operations that the window and the network server share.
 * Everything in `corpo` comes from outside and is checked before use.
 *
 * @param dopoImpostazioni - called after the settings are saved
 * @returns the operations by name
 */
export function creaServizio(dopoImpostazioni: () => void): Record<NomeOperazione, Esecuzione> {
  const operazioni: Record<NomeOperazione, Esecuzione> = {
    getState: (_corpo, chi) => fotografia(chi),

    ollamaStatus: () => ollamaStatus(getSettings()),

    unloadModel: async (corpo) => {
      const settings = getSettings()
      try {
        await unloadModel(settings, boundedText(corpo.model, MODEL_NAME_MAX) || settings.defaultModel)
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error)
        return { ...(await ollamaStatus(settings)), error: message }
      }
      return ollamaStatus(settings)
    },

    saveSettings: (corpo, chi) => {
      const parziale = receivedSettings(corpo)
      if (chi.remoto) for (const chiave of CAMPI_SOLO_MAC) delete parziale[chiave]
      // The digest time is an automation: the same rule applies.
      if (automazioniChiuse(chi)) delete parziale.digestOra
      const prima = getSettings().apriAllAvvio
      updateSettings(parziale)
      if (getSettings().apriAllAvvio !== prima) iscriviAllAvvio(getSettings().apriAllAvvio)
      dopoImpostazioni()
      return fotografia(chi)
    },

    createConversation: (corpo, chi) => {
      createConversation({ quadernoId: boundedText(corpo.quadernoId, 80) })
      return fotografia(chi)
    },

    renameConversation: (corpo, chi) => {
      // Whoever saves the title also shortens it.
      if (typeof corpo.title === 'string') renameConversation(boundedText(corpo.id), corpo.title)
      return fotografia(chi)
    },

    deleteConversation: (corpo, chi) => {
      const id = boundedText(corpo.id)
      // If it is answering there, stop first: what was written stays, for «Annulla».
      if (rispostaInCorso()?.conversationId === id) stopChat()
      deleteConversation(id)
      return fotografia(chi)
    },

    ripristinaConversazione: (corpo, chi) => {
      ripristinaConversazione(boundedText(corpo.id))
      return fotografia(chi)
    },

    fissaConversazione: (corpo, chi) => {
      if (typeof corpo.fissata === 'boolean') fissaConversazione(boundedText(corpo.id), corpo.fissata)
      return fotografia(chi)
    },

    rewindLastTurn: (corpo, chi) => {
      const result = rewindLastTurn(boundedText(corpo.id))
      return {
        text: result?.text ?? null,
        image: result?.image ?? null,
        documento: result?.documento ?? null,
        documenti: result?.documenti ?? [],
        state: fotografia(chi)
      }
    },

    compattaChat: async (corpo, chi) => {
      const id = boundedText(corpo.id)
      const result = await compattaConversazione(id, (text) => pubblica({ type: 'activity', conversationId: id, text }))
      return { ...result, state: fotografia(chi) }
    },

    decidiMemoria: (corpo, chi) => {
      // Only a real yes or no: the string "false" must not count as yes.
      if (typeof corpo.tieni === 'boolean') decidiMemoria(boundedText(corpo.conversationId), boundedText(corpo.messageId), corpo.tieni)
      return fotografia(chi)
    },

    setActive: (corpo, chi) => {
      const id = boundedText(corpo.id)
      // An id that matches no chat is not saved. Empty means no chat is open.
      if (getConversation(id)) setActive(id)
      else if (corpo.id === '' || corpo.id == null) setActive(null)
      return fotografia(chi)
    },

    patchConversation: (corpo, chi) => {
      const conversation = getConversation(boundedText(corpo.id))
      if (!conversation) return fotografia(chi)
      conversation.mode = knownMode(corpo.mode) ?? conversation.mode
      const model = boundedText(corpo.model, MODEL_NAME_MAX)
      if (model) {
        conversation.model = model
        updateSettings({ defaultModel: model })
      }
      if (typeof corpo.webSearch === 'boolean') conversation.webSearch = corpo.webSearch
      if (getSettings().quaderni.some((quaderno) => quaderno.id === corpo.quadernoId)) {
        conversation.quadernoId = String(corpo.quadernoId)
      }
      saveConversation(conversation)
      return fotografia(chi)
    },

    leggiArchivio: () => esportaArchivio(),

    importaArchivio: (corpo, chi) => {
      // It replaces everything: with the home network open, only whoever is at the computer may.
      const rifiuto = chi.remoto
        ? 'Una copia si rimette solo dal computer.'
        : rispostaInCorso()
          ? 'Aspetta che finisca la risposta, poi riprova.'
          : ''
      const result = rifiuto ? { ok: false, errore: rifiuto } : importaArchivio(corpo)
      return { ...result, state: fotografia(chi) }
    },

    apriQuaderno: async (corpo) => {
      const percorso = fileQuaderno(boundedText(corpo.id))
      if (!percorso) return { ok: false, errore: 'Salva le impostazioni, poi apri il file.' }
      const errore = await shell.openPath(percorso)
      return errore ? { ok: false, errore: 'Il file non si apre.' } : { ok: true }
    },

    salvaAutomazione: (corpo, chi) => {
      const rifiuto = automazioniChiuse(chi)
        ? SOLO_CON_CODICE
        : salvaAutomazione({ ...corpo, id: boundedText(corpo.id, 80) || crypto.randomUUID() })
          ? ''
          : 'Servono una richiesta, un’ora e almeno un giorno. Se sono già 20, prima toglierne una.'
      return { ok: !rifiuto, errore: rifiuto || undefined, state: fotografia(chi) }
    },

    eliminaAutomazione: (corpo, chi) => {
      if (automazioniChiuse(chi)) return { ok: false, errore: SOLO_CON_CODICE, state: fotografia(chi) }
      eliminaAutomazione(boundedText(corpo.id))
      return { ok: true, state: fotografia(chi) }
    },

    // Trying one is like writing in the chat: allowed from the phone even without the code.
    provaAutomazione: (corpo, chi) => {
      const automazione = getAutomazioni().find((item) => item.id === boundedText(corpo.id))
      const rifiuto = !automazione ? 'Questa automazione non c’è più.' : rispostaInCorso() ? OCCUPATO : ''
      const chatId = automazione && !rifiuto ? provaOra(automazione) : undefined
      return { ok: !rifiuto, errore: rifiuto || undefined, chatId, state: fotografia(chi) }
    }
  }
  for (const nome of CAMBIANO) operazioni[nome] = avvisando(operazioni[nome])
  return operazioni
}

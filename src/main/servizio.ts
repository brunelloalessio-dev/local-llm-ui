import { shell } from 'electron'
import type { Corpo, NomeOperazione } from '../shared/operazioni'
import type { Mode, Settings } from '../shared/types'
import { iscriviAllAvvio } from './avvio'
import { compattaConversazione, rispostaInCorso, stopChat } from './chat'
import { pubblica } from './flusso'
import { ollamaStatus, unloadModel } from './ollama'
import {
  allineaQuaderni,
  createConversation,
  decidiMemoria,
  deleteConversation,
  esportaArchivio,
  fileQuaderno,
  fissaConversazione,
  getConversation,
  getSettings,
  getState,
  importaArchivio,
  renameConversation,
  rewindLastTurn,
  ripristinaConversazione,
  saveConversation,
  setActive,
  sortedConversations,
  updateSettings
} from './store'

/** Chi chiede: la finestra del Mac, oppure un altro dispositivo. */
export type Chiamante = { remoto: boolean }

/** Da un altro dispositivo questi non si cambiano. */
// `retentionDays` è qui perché da fuori basterebbe scrivere 1 per far sparire le chat al prossimo avvio.
export const CAMPI_SOLO_MAC = [
  'pythonPath',
  'ollamaUrl',
  'provider',
  'openaiBaseUrl',
  'apiKey',
  'apriAllAvvio',
  'retentionDays'
] as const

export function fotografia(chi: Chiamante) {
  allineaQuaderni()
  const state = getState()
  const { apiKey, ...senzaChiave } = state.settings
  return {
    // La chiave non esce verso gli altri dispositivi.
    settings: (chi.remoto ? senzaChiave : { ...senzaChiave, apiKey }) as Settings,
    conversations: sortedConversations(),
    activeId: state.activeId,
    inCorso: rispostaInCorso()
  }
}

type Esecuzione = (corpo: Corpo, chi: Chiamante) => unknown

/** Dopo queste gli altri schermi rileggono. setActive no: ognuno guarda la chat che vuole. */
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
  'importaArchivio'
]

const testo = (valore: unknown): string => String(valore || '')

function avvisando(esegui: Esecuzione): Esecuzione {
  const avvisa = () => pubblica({ type: 'cambiato' })
  return (corpo, chi) => {
    const esito = esegui(corpo, chi)
    if (esito instanceof Promise) return esito.finally(avvisa)
    avvisa()
    return esito
  }
}

export function creaServizio(dopoImpostazioni: () => void): Record<NomeOperazione, Esecuzione> {
  const operazioni: Record<NomeOperazione, Esecuzione> = {
    getState: (_corpo, chi) => fotografia(chi),

    ollamaStatus: () => ollamaStatus(getSettings()),

    unloadModel: async (corpo) => {
      const settings = getSettings()
      try {
        await unloadModel(settings, testo(corpo.model) || settings.defaultModel)
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error)
        return { ...(await ollamaStatus(settings)), error: message }
      }
      return ollamaStatus(settings)
    },

    saveSettings: (corpo, chi) => {
      const parziale = { ...corpo }
      if (chi.remoto) for (const chiave of CAMPI_SOLO_MAC) delete parziale[chiave]
      const prima = getSettings().apriAllAvvio
      updateSettings(parziale as Partial<Settings>)
      if (getSettings().apriAllAvvio !== prima) iscriviAllAvvio(getSettings().apriAllAvvio)
      dopoImpostazioni()
      return fotografia(chi)
    },

    createConversation: (corpo, chi) => {
      createConversation({ quadernoId: testo(corpo.quadernoId) })
      return fotografia(chi)
    },

    renameConversation: (corpo, chi) => {
      renameConversation(testo(corpo.id), testo(corpo.title))
      return fotografia(chi)
    },

    deleteConversation: (corpo, chi) => {
      const id = testo(corpo.id)
      // Se sta rispondendo lì si ferma prima: quello che ha scritto resta, per «Annulla».
      if (rispostaInCorso()?.conversationId === id) stopChat()
      deleteConversation(id)
      return fotografia(chi)
    },

    ripristinaConversazione: (corpo, chi) => {
      ripristinaConversazione(testo(corpo.id))
      return fotografia(chi)
    },

    fissaConversazione: (corpo, chi) => {
      fissaConversazione(testo(corpo.id), Boolean(corpo.fissata))
      return fotografia(chi)
    },

    rewindLastTurn: (corpo, chi) => {
      const result = rewindLastTurn(testo(corpo.id))
      return {
        text: result?.text ?? null,
        image: result?.image ?? null,
        documento: result?.documento ?? null,
        documenti: result?.documenti ?? [],
        state: fotografia(chi)
      }
    },

    compattaChat: async (corpo, chi) => {
      const id = testo(corpo.id)
      const result = await compattaConversazione(id, (text) => pubblica({ type: 'activity', conversationId: id, text }))
      return { ...result, state: fotografia(chi) }
    },

    decidiMemoria: (corpo, chi) => {
      decidiMemoria(testo(corpo.conversationId), testo(corpo.messageId), Boolean(corpo.tieni))
      return fotografia(chi)
    },

    setActive: (corpo, chi) => {
      setActive(testo(corpo.id) || null)
      return fotografia(chi)
    },

    patchConversation: (corpo, chi) => {
      const conversation = getConversation(testo(corpo.id))
      if (!conversation) return fotografia(chi)
      if (corpo.mode) conversation.mode = corpo.mode as Mode
      if (typeof corpo.model === 'string' && corpo.model) {
        conversation.model = corpo.model
        updateSettings({ defaultModel: corpo.model })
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
      // Sostituisce tutto: con la rete di casa aperta lo fa solo chi sta al computer.
      const rifiuto = chi.remoto
        ? 'Una copia si rimette solo dal computer.'
        : rispostaInCorso()
          ? 'Aspetta che finisca la risposta, poi riprova.'
          : ''
      const result = rifiuto ? { ok: false, errore: rifiuto } : importaArchivio(corpo)
      return { ...result, state: fotografia(chi) }
    },

    apriQuaderno: async (corpo) => {
      const percorso = fileQuaderno(testo(corpo.id))
      if (!percorso) return { ok: false, errore: 'Salva le impostazioni, poi apri il file.' }
      const errore = await shell.openPath(percorso)
      return errore ? { ok: false, errore: 'Il file non si apre.' } : { ok: true }
    }
  }
  for (const nome of CAMBIANO) operazioni[nome] = avvisando(operazioni[nome])
  return operazioni
}

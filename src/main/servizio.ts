import { shell } from 'electron'
import type { Corpo, NomeOperazione } from '../shared/operazioni'
import type { Mode, Settings } from '../shared/types'
import { compattaConversazione, rispostaInCorso } from './chat'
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
  saveConversation,
  setActive,
  sortedConversations,
  updateSettings
} from './store'

/** Chi chiede: la finestra del Mac, oppure un altro dispositivo. */
export type Chiamante = { remoto: boolean }

/** Da un altro dispositivo questi non si cambiano. */
export const CAMPI_SOLO_MAC = ['pythonPath', 'ollamaUrl', 'provider', 'openaiBaseUrl', 'apiKey'] as const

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

const testo = (valore: unknown): string => String(valore || '')

export function creaServizio(dopoImpostazioni: () => void): Record<NomeOperazione, Esecuzione> {
  return {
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
      updateSettings(parziale as Partial<Settings>)
      dopoImpostazioni()
      return fotografia(chi)
    },

    createConversation: (_corpo, chi) => {
      createConversation()
      return fotografia(chi)
    },

    renameConversation: (corpo, chi) => {
      renameConversation(testo(corpo.id), testo(corpo.title))
      return fotografia(chi)
    },

    deleteConversation: (corpo, chi) => {
      deleteConversation(testo(corpo.id))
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
      const result = await compattaConversazione(testo(corpo.id))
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
      saveConversation(conversation)
      return fotografia(chi)
    },

    leggiArchivio: () => esportaArchivio(),

    importaArchivio: (corpo, chi) => {
      const result = importaArchivio(corpo)
      return { ...result, state: fotografia(chi) }
    },

    apriQuaderno: async (corpo) => {
      const percorso = fileQuaderno(testo(corpo.id))
      if (!percorso) return { ok: false, errore: 'Salva le impostazioni, poi apri il file.' }
      const errore = await shell.openPath(percorso)
      return errore ? { ok: false, errore: 'Il file non si apre.' } : { ok: true }
    }
  }
}

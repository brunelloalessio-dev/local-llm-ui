import { shell } from 'electron'
import { indirizziPerGliAltri } from '../shared/modello'
import type { Corpo, NomeOperazione } from '../shared/operazioni'
import { impostazioniRicevute, MODELLO_MAX, modo, testo } from '../shared/richieste'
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
  // Chiave, percorso di Python e indirizzo del modello non escono verso gli altri dispositivi.
  const perGliAltri = { ...senzaChiave, pythonPath: '', ...indirizziPerGliAltri(state.settings) }
  return {
    settings: (chi.remoto ? perGliAltri : state.settings) as Settings,
    conversations: sortedConversations(),
    activeId: state.activeId,
    automazioni: getAutomazioni(),
    inCorso: rispostaInCorso()
  }
}

/** Una richiesta che parte da sola la decide chi sta al computer, o chi ha il codice. */
const automazioniChiuse = (chi: Chiamante): boolean => chi.remoto && !getSettings().richiediCodice
const SOLO_CON_CODICE = 'Dal telefono le automazioni si cambiano solo con il codice d’accesso acceso.'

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
  'importaArchivio',
  'salvaAutomazione',
  'eliminaAutomazione',
  'provaAutomazione'
]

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
        await unloadModel(settings, testo(corpo.model, MODELLO_MAX) || settings.defaultModel)
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error)
        return { ...(await ollamaStatus(settings)), error: message }
      }
      return ollamaStatus(settings)
    },

    saveSettings: (corpo, chi) => {
      const parziale = impostazioniRicevute(corpo)
      if (chi.remoto) for (const chiave of CAMPI_SOLO_MAC) delete parziale[chiave]
      // L'ora del digest è un'automazione: vale la stessa regola.
      if (automazioniChiuse(chi)) delete parziale.digestOra
      const prima = getSettings().apriAllAvvio
      updateSettings(parziale)
      if (getSettings().apriAllAvvio !== prima) iscriviAllAvvio(getSettings().apriAllAvvio)
      dopoImpostazioni()
      return fotografia(chi)
    },

    createConversation: (corpo, chi) => {
      createConversation({ quadernoId: testo(corpo.quadernoId, 80) })
      return fotografia(chi)
    },

    renameConversation: (corpo, chi) => {
      // Il titolo lo accorcia chi lo salva.
      if (typeof corpo.title === 'string') renameConversation(testo(corpo.id), corpo.title)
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
      if (typeof corpo.fissata === 'boolean') fissaConversazione(testo(corpo.id), corpo.fissata)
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
      // Solo un sì o un no veri: la scritta "false" non deve valere un sì.
      if (typeof corpo.tieni === 'boolean') decidiMemoria(testo(corpo.conversationId), testo(corpo.messageId), corpo.tieni)
      return fotografia(chi)
    },

    setActive: (corpo, chi) => {
      const id = testo(corpo.id)
      // Un id che non è di nessuna chat non si salva. Vuoto vuol dire nessuna chat aperta.
      if (getConversation(id)) setActive(id)
      else if (corpo.id === '' || corpo.id == null) setActive(null)
      return fotografia(chi)
    },

    patchConversation: (corpo, chi) => {
      const conversation = getConversation(testo(corpo.id))
      if (!conversation) return fotografia(chi)
      conversation.mode = modo(corpo.mode) ?? conversation.mode
      const model = testo(corpo.model, MODELLO_MAX)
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
    },

    salvaAutomazione: (corpo, chi) => {
      const rifiuto = automazioniChiuse(chi)
        ? SOLO_CON_CODICE
        : salvaAutomazione({ ...corpo, id: testo(corpo.id, 80) || crypto.randomUUID() })
          ? ''
          : 'Servono una richiesta, un’ora e almeno un giorno. Se sono già 20, prima toglierne una.'
      return { ok: !rifiuto, errore: rifiuto || undefined, state: fotografia(chi) }
    },

    eliminaAutomazione: (corpo, chi) => {
      if (automazioniChiuse(chi)) return { ok: false, errore: SOLO_CON_CODICE, state: fotografia(chi) }
      eliminaAutomazione(testo(corpo.id))
      return { ok: true, state: fotografia(chi) }
    },

    // Provarne una è come scrivere in chat: si può anche dal telefono senza codice.
    provaAutomazione: (corpo, chi) => {
      const automazione = getAutomazioni().find((item) => item.id === testo(corpo.id))
      const rifiuto = !automazione ? 'Questa automazione non c’è più.' : rispostaInCorso() ? OCCUPATO : ''
      const chatId = automazione && !rifiuto ? provaOra(automazione) : undefined
      return { ok: !rifiuto, errore: rifiuto || undefined, chatId, state: fotografia(chi) }
    }
  }
  for (const nome of CAMBIANO) operazioni[nome] = avvisando(operazioni[nome])
  return operazioni
}

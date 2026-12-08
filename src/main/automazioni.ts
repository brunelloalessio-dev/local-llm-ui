import { powerMonitor, powerSaveBlocker } from 'electron'
import { ID_DIGEST, nuovoTentativo, prossimaDaEseguire, titoloChat, type Automazione } from '../shared/automazioni'
import { giornoLocale, restanoTentativi } from '../shared/digest'
import { quadernoBase } from '../shared/quaderni'
import type { Conversation } from '../shared/types'
import { rispostaInCorso, startChat } from './chat'
import { pubblica } from './flusso'
import { ollamaStatus } from './ollama'
import {
  createConversation,
  deleteConversation,
  getAutomazioni,
  getConversation,
  getSettings,
  saveConversation,
  segnaEsito
} from './store'

/** Quella appena preparata, per chi deve avvisare. */
export type Pronta = { automazione: Automazione; chatId: string }

let lavorando = false

/** La chat in cui scrive un'automazione. Non ruba il posto a quella che si sta guardando. */
function preparaChat(automazione: Automazione, adesso: Date): Conversation {
  const { quaderni } = getSettings()
  const progetto = quaderni.find((quaderno) => quaderno.id === automazione.quadernoId) ?? quadernoBase(quaderni)
  const chat = createConversation({ attiva: false, quadernoId: progetto.id })
  chat.title = titoloChat(automazione, adesso)
  chat.mode = automazione.mode
  chat.webSearch = automazione.webSearch
  return chat
}

function scrivi(automazione: Automazione, chat: Conversation): Promise<void> {
  return startChat(
    pubblica,
    {
      conversationId: chat.id,
      userId: crypto.randomUUID(),
      assistantId: crypto.randomUUID(),
      text: automazione.richiesta,
      mode: automazione.mode,
      model: chat.model,
      webSearch: automazione.webSearch
    },
    { automatico: true }
  )
}

/**
 * «Prova ora»: parte subito e non conta come appuntamento, quindi non scrive l'esito.
 * Chi chiama controlla che il modello non stia già rispondendo.
 */
export function provaOra(automazione: Automazione, adesso = new Date()): string {
  const chat = preparaChat(automazione, adesso)
  saveConversation(chat)
  void scrivi(automazione, chat)
  return chat.id
}

/**
 * Esegue l'automazione che aspetta, se è l'ora e il modello è libero.
 * Una per volta: le altre toccano ai giri dopo.
 */
export async function controllaAutomazioni(adesso = new Date(), pronta: (fatta: Pronta) => void = () => {}): Promise<void> {
  if (lavorando || rispostaInCorso() || !prossimaDaEseguire(getAutomazioni(), adesso)) return
  lavorando = true
  let sveglio: number | undefined
  try {
    // Se il modello non risponde non conta come tentativo: si riprova al prossimo giro.
    if (!(await ollamaStatus(getSettings())).online || rispostaInCorso()) return
    // Si rilegge: nell'attesa può essere stata spenta o spostata.
    const scelta = prossimaDaEseguire(getAutomazioni(), adesso)
    if (!scelta) return
    const { automazione, previsto } = scelta
    sveglio = powerSaveBlocker?.start('prevent-app-suspension')

    const chat = preparaChat(automazione, adesso)
    // Il giorno in cui si scrive, non quello dell'appuntamento: recuperato dopo mezzanotte
    // porta le notizie di oggi, e le pagine più vecchie sul telefono aprono quella con il loro tasto.
    if (automazione.id === ID_DIGEST) chat.digestDel = giornoLocale(adesso)
    saveConversation(chat)
    const tentativo = nuovoTentativo(automazione, previsto, adesso)
    segnaEsito(automazione.id, tentativo)

    await scrivi(automazione, chat)

    const scritta = getConversation(chat.id)
    const risposta = scritta?.messages.at(-1)
    // Eliminata mentre scriveva: chi l'ha tolta non la vuole di nuovo tra un quarto d'ora.
    if (!scritta || (risposta && !risposta.error)) {
      segnaEsito(automazione.id, { ...tentativo, fatto: true })
      // Fermata a mano prima di scrivere: non c'è niente da annunciare.
      if (risposta?.content.trim()) pronta({ automazione, chatId: chat.id })
    } else if (restanoTentativi(tentativo.tentativi)) {
      // Si riproverà: la chat andata male non resta in elenco.
      deleteConversation(chat.id)
      pubblica({ type: 'risincronizza' })
    }
    // Gli schermi con le automazioni aperte rileggono com'è andata.
    pubblica({ type: 'cambiato' })
  } catch (error) {
    console.error('Automazione non riuscita:', error instanceof Error ? error.message : error)
  } finally {
    if (sveglio !== undefined) powerSaveBlocker.stop(sveglio)
    lavorando = false
  }
}

export function avviaAutomazioni(pronta?: (fatta: Pronta) => void): void {
  const controlla = () => void controllaAutomazioni(new Date(), pronta)
  setInterval(controlla, 60_000)
  setTimeout(controlla, 15_000)
  // Al risveglio la rete torna dopo qualche secondo.
  powerMonitor.on('resume', () => setTimeout(controlla, 20_000))
}

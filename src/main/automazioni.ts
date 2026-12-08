import { powerMonitor, powerSaveBlocker } from 'electron'
import { ID_DIGEST, nuovoTentativo, prossimaDaEseguire, titoloChat, type Automazione } from '../shared/automazioni'
import { giornoLocale, restanoTentativi } from '../shared/digest'
import { baseNotebook } from '../shared/notebooks'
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

/** The automation just prepared, for whoever has to notify. */
export type Pronta = { automazione: Automazione; chatId: string }

/** True while one is running, so that two checks do not overlap. */
let lavorando = false

/**
 * Creates the chat an automation writes into. It does not take the place of the one being
 * looked at.
 *
 * @param automazione - what is about to run
 * @param adesso - the current moment, for the title
 * @returns the new chat, not yet saved with these fields
 */
function preparaChat(automazione: Automazione, adesso: Date): Conversation {
  const { quaderni } = getSettings()
  const progetto = quaderni.find((quaderno) => quaderno.id === automazione.quadernoId) ?? baseNotebook(quaderni)
  const chat = createConversation({ attiva: false, quadernoId: progetto.id })
  chat.title = titoloChat(automazione, adesso)
  chat.mode = automazione.mode
  chat.webSearch = automazione.webSearch
  return chat
}

/**
 * Sends the automation's request as an ordinary message.
 *
 * @param automazione - its request, mode and web setting
 * @param chat - where to write
 * @returns resolves when the reply is over
 */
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
 * «Prova ora»: starts at once and does not count as a scheduled run, so no result is
 * recorded. The caller checks that the model is not already answering.
 *
 * @param automazione - which one
 * @param adesso - the current moment
 * @returns the id of the chat being written
 */
export function provaOra(automazione: Automazione, adesso = new Date()): string {
  const chat = preparaChat(automazione, adesso)
  saveConversation(chat)
  void scrivi(automazione, chat)
  return chat.id
}

/**
 * Runs the automation that is waiting, if it is time and the model is free.
 * One at a time: the others get their turn in later rounds.
 *
 * @param adesso - the current moment
 * @param pronta - called when an answer is ready to be announced
 */
export async function controllaAutomazioni(adesso = new Date(), pronta: (fatta: Pronta) => void = () => {}): Promise<void> {
  if (lavorando || rispostaInCorso() || !prossimaDaEseguire(getAutomazioni(), adesso)) return
  lavorando = true
  let sveglio: number | undefined
  try {
    // A model that does not respond does not count as an attempt: retried next round.
    if (!(await ollamaStatus(getSettings())).online || rispostaInCorso()) return
    // Read again: during the wait it may have been turned off or moved.
    const scelta = prossimaDaEseguire(getAutomazioni(), adesso)
    if (!scelta) return
    const { automazione, previsto } = scelta
    sveglio = powerSaveBlocker?.start('prevent-app-suspension')

    const chat = preparaChat(automazione, adesso)
    // The day it is written, not the scheduled one: caught up after midnight it carries today's
    // news, and older pages on the phone open that one with their button.
    if (automazione.id === ID_DIGEST) chat.digestDel = giornoLocale(adesso)
    saveConversation(chat)
    const tentativo = nuovoTentativo(automazione, previsto, adesso)
    segnaEsito(automazione.id, tentativo)

    await scrivi(automazione, chat)

    const scritta = getConversation(chat.id)
    const risposta = scritta?.messages.at(-1)
    // Deleted while writing: whoever removed it does not want it again in a quarter of an hour.
    if (!scritta || (risposta && !risposta.error)) {
      segnaEsito(automazione.id, { ...tentativo, fatto: true })
      // Stopped by hand before writing: there is nothing to announce.
      if (risposta?.content.trim()) pronta({ automazione, chatId: chat.id })
    } else if (restanoTentativi(tentativo.tentativi)) {
      // It will be retried: the failed chat does not stay in the list.
      deleteConversation(chat.id)
      pubblica({ type: 'risincronizza' })
    }
    // Screens with the automations open read again how it went.
    pubblica({ type: 'cambiato' })
  } catch (error) {
    console.error('Automazione non riuscita:', error instanceof Error ? error.message : error)
  } finally {
    if (sveglio !== undefined) powerSaveBlocker.stop(sveglio)
    lavorando = false
  }
}

/**
 * Checks every minute, shortly after startup and after waking up.
 *
 * @param pronta - passed to `controllaAutomazioni`
 */
export function avviaAutomazioni(pronta?: (fatta: Pronta) => void): void {
  /** One check, with the current time. */
  const controlla = () => void controllaAutomazioni(new Date(), pronta)
  setInterval(controlla, 60_000)
  setTimeout(controlla, 15_000)
  // After waking up the network takes a few seconds to come back.
  powerMonitor.on('resume', () => setTimeout(controlla, 20_000))
}

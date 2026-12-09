import { powerMonitor, powerSaveBlocker } from 'electron'
import { recordError } from './errorLog'
import { changeNote, previousRun } from '../shared/automationChange'
import { DIGEST_ID, newAttempt, nextDueRun, chatTitle, shownRequest, type Automation } from '../shared/automations'
import { localDay, hasAttemptsLeft } from '../shared/digest'
import { baseNotebook } from '../shared/notebooks'
import type { Conversation } from '../shared/types'
import { replyInProgress, startChat } from './chat'
import { publish } from './eventStream'
import { ollamaStatus } from './ollama'
import {
  createConversation,
  deleteConversation,
  getAutomations,
  getConversation,
  getSettings,
  sortedConversations,
  saveConversation,
  recordOutcome,
  noteExpiringChats
} from './store'
import { computerTexts } from './language'

/** The automation just prepared, for whoever has to notify. */
export type Finished = { automazione: Automation; chatId: string }

/** True while one is running, so that two checks do not overlap. */
let working = false

/**
 * Creates the chat an automation writes into. It does not take the place of the one being
 * looked at.
 *
 * @param automation - what is about to run
 * @param now - the current moment, for the title
 * @returns the new chat, not yet saved with these fields
 */
function prepareChat(automation: Automation, now: Date): Conversation {
  const { quaderni: notebooks } = getSettings()
  const project = notebooks.find((notebook) => notebook.id === automation.quadernoId) ?? baseNotebook(notebooks)
  const chat = createConversation({ attiva: false, quadernoId: project.id })
  chat.title = chatTitle(automation, now, computerTexts().automations)
  chat.mode = automation.mode
  chat.webSearch = automation.webSearch
  chat.automatic = true
  chat.automationId = automation.id
  return chat
}

/**
 * Sends the automation's request as an ordinary message.
 *
 * @param automation - its request, mode and web setting
 * @param chat - where to write
 * @returns resolves when the reply is over
 */
function writeAnswer(automation: Automation, chat: Conversation): Promise<void> {
  return startChat(
    publish,
    {
      conversationId: chat.id,
      userId: crypto.randomUUID(),
      assistantId: crypto.randomUUID(),
      text: shownRequest(automation, computerTexts().automations),
      mode: automation.mode,
      model: chat.model,
      webSearch: automation.webSearch
    },
    { automatico: true, confronto: changeNote(previousRun(sortedConversations(), automation.id, chat.id)) }
  )
}

/**
 * «Prova ora»: starts at once and does not count as a scheduled run, so no result is
 * recorded. The caller checks that the model is not already answering.
 *
 * @param automation - which one
 * @param now - the current moment
 * @returns the id of the chat being written
 */
export function runNow(automation: Automation, now = new Date()): string {
  const chat = prepareChat(automation, now)
  saveConversation(chat)
  void writeAnswer(automation, chat)
  return chat.id
}

/**
 * Runs the automation that is waiting, if it is time and the model is free.
 * One at a time: the others get their turn in later rounds.
 *
 * @param now - the current moment
 * @param onFinished - called when an answer is ready to be announced
 */
export async function checkAutomations(
  now = new Date(),
  onFinished: (finished: Finished) => void = () => {}
): Promise<void> {
  if (working || replyInProgress() || !nextDueRun(getAutomations(), now)) return
  working = true
  let keepAwake: number | undefined
  try {
    // A model that does not respond does not count as an attempt: retried next round.
    if (!(await ollamaStatus(getSettings())).online || replyInProgress()) return
    // Read again: during the wait it may have been turned off or moved.
    const due = nextDueRun(getAutomations(), now)
    if (!due) return
    const { automazione: automation, previsto: planned } = due
    keepAwake = powerSaveBlocker?.start('prevent-app-suspension')

    const chat = prepareChat(automation, now)
    // The day it is written, not the scheduled one: caught up after midnight it carries today's
    // news, and older pages on the phone open that one with their button.
    if (automation.id === DIGEST_ID) chat.digestDel = localDay(now)
    saveConversation(chat)
    const attempt = newAttempt(automation, planned, now)
    recordOutcome(automation.id, attempt)

    await writeAnswer(automation, chat)

    const written = getConversation(chat.id)
    const answer = written?.messages.at(-1)
    // Deleted while writing: whoever removed it does not want it again in a quarter of an hour.
    if (!written || (answer && !answer.error)) {
      recordOutcome(automation.id, { ...attempt, fatto: true })
      // Stopped by hand before writing: there is nothing to announce.
      if (answer?.content.trim()) onFinished({ automazione: automation, chatId: chat.id })
    } else if (hasAttemptsLeft(attempt.tentativi)) {
      // It will be retried: the failed chat does not stay in the list.
      deleteConversation(chat.id)
      publish({ type: 'risincronizza' })
    }
    // Screens with the automations open read again how it went.
    publish({ type: 'cambiato' })
  } catch (error) {
    console.error('Automazione non riuscita:', error instanceof Error ? error.message : error)
    recordError('automazione', error instanceof Error ? error.message : String(error))
  } finally {
    if (keepAwake !== undefined) powerSaveBlocker.stop(keepAwake)
    working = false
  }
}

/**
 * Checks every minute, shortly after startup and after waking up.
 *
 * @param onFinished - passed to `checkAutomations`
 */
export function startAutomations(onFinished?: (finished: Finished) => void): void {
  /** One check, with the current time. */
  const check = () => {
    // The same clock serves the expiry warnings: Fioca can stay open for weeks.
    if (noteExpiringChats()) publish({ type: 'risincronizza' })
    void checkAutomations(new Date(), onFinished)
  }
  setInterval(check, 60_000)
  setTimeout(check, 15_000)
  // After waking up the network takes a few seconds to come back.
  powerMonitor.on('resume', () => setTimeout(check, 20_000))
}

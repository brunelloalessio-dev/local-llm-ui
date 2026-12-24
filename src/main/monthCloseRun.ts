/**
 * Writes the month-end table into the chat the automation just opened.
 * The comment is asked of the model only when it is already loaded or the free memory can hold it.
 * Otherwise the table is the whole answer: a closing does not wait on a model that will not fit.
 */
import { MONTH_CLOSE_ID, shownRequest, type Automation } from '../shared/automations'
import { monthCloseRows, monthCloseText } from '../shared/monthClose'
import { safeComment } from '../shared/monthCloseComment'
import { monthCloseEvents } from '../shared/monthCloseCard'
import { setEvents } from '../shared/eventList'
import { listCalendars } from './calendar'
import { calendarWriteOn } from './reply/calendarCall'
import { MODEL_CATALOG } from '../shared/modelCatalog'
import { externalService } from '../shared/modelLocation'
import { shortOfMemory } from '../shared/modelSize'
import { askOnce, modelIsLoaded } from './ollama'
import { ollamaStatus } from './ollamaStatus'
import { projectDocuments } from './projectDocuments'
import { DOCUMENT_SEARCH_TOOL } from '../shared/projectDocuments'
import { publish } from './eventStream'
import { computerTexts } from './language'
import { getConversation, getSettings, saveConversation } from './store'
import type { Conversation, UiMessage as ChatMessage } from '../shared/types'

/** Told to the model with the table. No date: the request must stay the same from one run to the next. */
const COMMENT =
  'La tabella è già completa, presa dai documenti. Scrivi solo un commento breve sulle cose da fare. Non aggiungere importi, date o righe. Rispondi nella lingua della tabella.'

/**
 * Whether the model can write the comment without being loaded into too little memory.
 *
 * @param model - the model of the chat
 * @returns true when it is already loaded, or the free memory can hold it
 */
export async function modelMayComment(model: string): Promise<boolean> {
  const settings = getSettings()
  const status = await ollamaStatus(settings)
  // A cloud model is online even with Ollama installed here: the table must not leave.
  if (externalService(settings, model, status.remoti) !== null) return false
  if (!status.online) return false
  // ! Before the memory: some computers do not say how much is free, and a loaded model needs none.
  if (modelIsLoaded(status, model)) return true
  if (status.available === undefined) return false
  const size = status.sizes?.[model] ?? MODEL_CATALOG.find((item) => item.name === model)?.bytes
  if (!size) return false
  return !shortOfMemory(
    {
      sizes: { ...status.sizes, [model]: size },
      loaded: status.loaded,
      available: status.available,
      inMemory: status.inMemory
    },
    model
  )
}

/**
 * The table for this run, from the documents of the automation's project.
 *
 * @param automation - the month-end closing
 * @param now - the day it runs
 * @returns the markdown table, or a line when there is no deadline
 */
export function tableFor(automation: Automation, now: Date): string {
  return monthCloseText(projectDocuments(automation.quadernoId), now, computerTexts().automations.monthClose)
}

/**
 * The card of the deadlines still to come, when Fioca may propose events.
 *
 * @param automation - the closing
 * @param now - the day it runs
 * @returns the events of the card, empty without permission or without deadlines
 */
function cardFor(automation: Automation, now: Date) {
  if (!calendarWriteOn(getSettings())) return []
  const rows = monthCloseRows(projectDocuments(automation.quadernoId), now, computerTexts().automations.monthClose)
  return monthCloseEvents(rows, now, process.platform === 'darwin')
}

/**
 * Asks the Mac for the reminder lists and calendars, and puts them on the card just saved.
 * Without them the card adds to the default one.
 *
 * @param chatId - the chat of the closing
 */
async function offerCalendars(chatId: string): Promise<void> {
  const signal = new AbortController().signal
  const [lists, calendars] = await Promise.all([listCalendars('reminder', signal), listCalendars('event', signal)])
  if (lists.length < 2 && calendars.length < 2) return
  const chat = getConversation(chatId)
  const answer = chat?.messages.at(-1)
  const first = answer?.calendarEvent
  if (!chat || !first || first.state !== 'proposed') return
  if (lists.length > 1) first.calendars = lists
  if (calendars.length > 1) first.other = { calendars }
  saveConversation(chat)
  publish({ type: 'cambiato' })
}

/**
 * Saves the chat with the request and the table, so the screen can open it at once.
 *
 * @param chat - the chat just created, still empty
 * @param automation - the closing
 * @param table - the answer
 */
export function saveMonthClose(chat: Conversation, automation: Automation, table: string, now: Date): void {
  const request = shownRequest(automation, computerTexts().automations)
  const answer: ChatMessage = { id: crypto.randomUUID(), role: 'assistant', content: table, modello: chat.model }
  const events = cardFor(automation, now)
  if (events.length) setEvents(answer, events)
  chat.messages.push({ id: crypto.randomUUID(), role: 'user', content: request }, answer)
  // ! The table is text of the project documents: marked like a search in them, so it never goes to an online model.
  chat.transcript.push(
    { role: 'user', content: request },
    { role: 'assistant', content: table, tool_name: DOCUMENT_SEARCH_TOOL }
  )
  chat.updatedAt = Date.now()
  saveConversation(chat)
  if (events[0]?.other) void offerCalendars(chat.id)
}

/**
 * Asks the model for a comment and adds it under the table. Does nothing when the model would not fit,
 * and leaves the table as it is when the model does not answer.
 *
 * @param chatId - the chat the table was saved in
 * @param model - the model of the chat
 * @param table - the answer already shown
 */
export async function commentOnTable(chatId: string, model: string, table: string): Promise<void> {
  if (!(await modelMayComment(model))) return
  const settings = getSettings()
  const comment = await askOnce(settings, model, COMMENT, table, new AbortController().signal).catch(() => '')
  const extra = safeComment(comment, table)
  if (!extra) return
  const chat = getConversation(chatId)
  const answer = chat?.messages.at(-1)
  if (!chat || answer?.role !== 'assistant' || !answer.content.startsWith(table.slice(0, 24))) return
  answer.content = `${table}\n\n${extra}`
  const spoken = chat.transcript.at(-1)
  if (spoken?.role === 'assistant') spoken.content = answer.content
  saveConversation(chat)
  publish({ type: 'cambiato' })
}

/** @returns true for the ready-made month-end closing */
export const isMonthClose = (automation: Automation): boolean => automation.id === MONTH_CLOSE_ID

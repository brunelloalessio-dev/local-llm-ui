// What happens with Web on before something local is used: the question, and switching Web off.
import { CALENDAR_TOOL, type CalendarBlock } from '../../shared/calendar'
import { REMINDERS_TOOL } from '../../shared/reminders'
import { DOCUMENT_SEARCH_TOOL } from '../../shared/projectDocuments'
import type { Conversation, OllamaToolCall, UiMessage } from '../../shared/types'
import { saveConversation } from '../store'
import { askOnAnswer } from './askCard'
import type { Emit } from './running'

/** The parts of the reply being written that this question reads and changes. */
type WebReply = {
  emit: Emit
  conversation: Conversation
  draft: UiMessage
  controller: AbortController
  web: boolean
  calendar: CalendarBlock | null
  reminders: CalendarBlock | null
}

/**
 * Switches Web off for the rest of this reply and for the chat, so that what is read next stays here.
 * The screens are told at once, so the button does not look on while the answer goes on.
 *
 * @param live - the reply
 */
export function goOffline(live: Pick<WebReply, 'web' | 'conversation' | 'emit'>): void {
  live.web = false
  live.conversation.webSearch = false
  saveConversation(live.conversation)
  live.emit({ type: 'webOff', conversationId: live.conversation.id })
}

/**
 * With Web on, asks before reading the Calendar, the reminders or the project documents.
 *
 * @param live - the reply
 * @param call - the call, whatever tool it names
 * @returns `run` to go on, `refused` after a no (the model is told), `stop` when Stop arrived
 */
export async function askBeforeReading(live: WebReply, call: OllamaToolCall): Promise<'run' | 'refused' | 'stop'> {
  const name = call.function.name
  const reads =
    name === CALENDAR_TOOL
      ? 'calendar'
      : name === REMINDERS_TOOL
        ? 'reminders'
        : name === DOCUMENT_SEARCH_TOOL
          ? 'documents'
          : null
  // The documents are offered only where they may be read (`offersDocuments`): no block to check.
  const open =
    reads === 'calendar' ? live.calendar === null : reads === 'reminders' ? live.reminders === null : reads !== null
  if (!reads || !open || !live.web) return 'run'
  const { emit, conversation, draft } = live
  const context = { emit, conversation, draft, signal: live.controller.signal }
  const choice = await askOnAnswer(context, { server: '', tool: '', detail: '', web: true, reads })
  if (choice === null) return 'stop'
  if (choice === 'offline') goOffline(live)
  if (choice !== 'no') return 'run'
  conversation.transcript.push({ role: 'tool', tool_name: name, content: 'L’utente non l’ha consentito.' })
  return 'refused'
}

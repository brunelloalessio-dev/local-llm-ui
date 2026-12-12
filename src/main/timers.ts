// The timers set by the model in a chat: kept on the answer that set them, rearmed at every start.
import { publish } from './eventStream'
import { computerTexts } from './language'
import { isWriting } from './reply/running'
import { summarizing } from './reply/summary'
import { getConversation, getState, saveConversation } from './store'
import { TIMER_MAX_RUNNING } from '../shared/limits'
import type { Conversation } from '../shared/types'

/** What happens when one rings: the chat and the line that was added to it. */
export type Rang = { chatId: string; text: string }

/** How long to wait before trying again when an answer is being written in the chat. */
const RETRY_MS = 3000
/** How many times to look again for an answer that is not saved yet. */
const MISSING_TRIES = 5

const waiting = new Map<string, NodeJS.Timeout>()

/** The key of a wait: a branched chat keeps the ids of the answers, so the id alone is not enough. */
const keyOf = (chatId: string, messageId: string): string => `${chatId}:${messageId}`
let onRang: ((rang: Rang) => void) | undefined

/**
 * How many timers are running now, in every chat.
 *
 * @returns the count
 */
export function runningTimers(): number {
  let total = 0
  for (const chat of getState().conversations)
    for (const message of chat.messages) if (message.timer?.state === 'running') total += 1
  return total
}

/**
 * Whether one more timer may be set.
 *
 * @returns false at `TIMER_MAX_RUNNING`
 */
export function canSetTimer(): boolean {
  // The waits too: one armed on an answer not saved yet still counts.
  return Math.max(runningTimers(), waiting.size) < TIMER_MAX_RUNNING
}

/**
 * Starts the wait for a timer. A timer already due rings at once.
 *
 * @param chatId - the chat
 * @param messageId - the answer carrying the timer
 * @param dueAt - when it runs out
 */
export function armTimer(chatId: string, messageId: string, dueAt: number): void {
  clearTimeout(waiting.get(keyOf(chatId, messageId)))
  // setTimeout stops working above 2^31 ms: a week at most is asked, but a clock change must not break it.
  const delay = Math.min(Math.max(0, dueAt - Date.now()), 2 ** 31 - 1)
  waiting.set(
    keyOf(chatId, messageId),
    setTimeout(() => ring(chatId, messageId), delay)
  )
}

/**
 * Rings a timer: marks it done and adds a line to the chat, for the screens and the notification.
 * It waits if a reply is being written, so the line never lands in the middle of it.
 *
 * @param chatId - the chat
 * @param messageId - the answer carrying the timer
 * @param attempt - how many times it already waited for the answer to be saved
 */
function ring(chatId: string, messageId: string, attempt = 0): void {
  const key = keyOf(chatId, messageId)
  waiting.delete(key)
  const chat = getConversation(chatId)
  if (!chat) return
  const card = chat.messages.find((message) => message.id === messageId)?.timer
  // A stopped answer may not be saved yet: a few more tries before giving the timer up.
  const unsaved = !card && attempt < MISSING_TRIES
  // A compaction in progress would refuse to save if a line landed in the chat meanwhile.
  if (isWriting() || summarizing || unsaved) {
    waiting.set(
      key,
      setTimeout(() => ring(chatId, messageId, unsaved ? attempt + 1 : attempt), RETRY_MS)
    )
    return
  }
  if (!card || card.state !== 'running') return
  if (Date.now() < card.dueAt) return armTimer(chatId, messageId, card.dueAt)
  const target = chat.messages.find((message) => message.id === messageId)
  if (target?.timer) target.timer = { ...target.timer, state: 'done' }
  const line = computerTexts().computer.timerRang(card.text)
  addLine(chat, line)
  saveConversation(chat)
  publish({ type: 'cambiato' })
  onRang?.({ chatId, text: card.text })
}

/**
 * Adds the line to what is shown and to what the model reads, so it knows the timer rang.
 *
 * @param chat - the chat
 * @param line - the text
 */
function addLine(chat: Conversation, line: string): void {
  chat.messages.push({ id: crypto.randomUUID(), role: 'assistant', content: line })
  chat.transcript.push({ role: 'assistant', content: line })
}

/**
 * Cancels a running timer.
 *
 * @param chatId - the chat
 * @param messageId - the answer carrying the timer
 * @returns true if it was running and is now cancelled
 */
export function cancelTimer(chatId: string, messageId: string): boolean {
  const chat = getConversation(chatId)
  const target = chat?.messages.find((message) => message.id === messageId)
  if (!chat || !target?.timer || target.timer.state !== 'running') return false
  clearTimeout(waiting.get(keyOf(chatId, messageId)))
  waiting.delete(keyOf(chatId, messageId))
  target.timer = { ...target.timer, state: 'cancelled' }
  saveConversation(chat)
  return true
}

/**
 * Arms again every timer left running by the last session; the ones due meanwhile ring now.
 *
 * @param notify - called each time one rings, to show a notification
 */
export function startTimers(notify: (rang: Rang) => void): void {
  onRang = notify
  for (const chat of getState().conversations)
    for (const message of chat.messages)
      if (message.timer?.state === 'running') armTimer(chat.id, message.id, message.timer.dueAt)
}

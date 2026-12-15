/*
 * Fioca. Copyright (C) 2026 Alessio Brunello.
 * SPDX-License-Identifier: AGPL-3.0-only
 * Software libero senza alcuna garanzia, con condizioni aggiuntive (articolo 7): vedi LICENSE e NOTICE.
 * Free software, no warranty; additional terms under section 7 apply: see LICENSE and NOTICE.
 */
// Putting one chat at the end of another. Pure logic: the storage only saves the result.
import { eventsOf, setEvents } from './eventList'
import { isSummary } from './summary'
import type { UiMessage, Conversation } from './types'

/**
 * Closes the cards still waiting on copied messages: the original keeps them in the bin or in its own chat,
 * and the same event, script, change or timer must not happen twice. Changes the messages it is given.
 *
 * @param messages the copies
 */
export function closeCards(messages: UiMessage[]): void {
  for (const item of messages) {
    if (item.memoria?.stato === 'proposta') item.memoria = { ...item.memoria, stato: 'scartata' }
    if (item.automazione?.stato === 'proposta') item.automazione = { ...item.automazione, stato: 'scartata' }
    if (item.calendarEvent)
      setEvents(
        item,
        eventsOf(item).map((event) => (event.state === 'proposed' ? { ...event, state: 'dropped' as const } : event))
      )
    if (item.codeRun?.state === 'proposed') item.codeRun = { ...item.codeRun, state: 'dropped' }
    // «Undo» of an applied change stays with the original.
    if (item.patch?.state === 'proposed') item.patch = { ...item.patch, state: 'dropped' }
    else if (item.patch?.backup) item.patch = { ...item.patch, backup: undefined }
    if (item.timer?.state === 'running') item.timer = { ...item.timer, state: 'cancelled' }
  }
}

/**
 * Whether a chat can take part in a merge. Temporary chats are never saved, coding chats belong to a
 * repository, and Telegram chats to a person.
 *
 * @param chat the chat
 * @returns true if it can be the one that stays
 */
export function canMerge(chat: Conversation): boolean {
  return !chat.temporary && !chat.repoId && !chat.telegramId
}

/**
 * Whether a chat can be added to another. ! A compacted one cannot: its summary would end up in the middle,
 * where it passes for a message of the writer.
 *
 * @param target the chat that stays
 * @param source the chat to add
 * @returns true if `source` can go at the end of `target`
 */
export function canJoin(target: Conversation, source: Conversation): boolean {
  return (
    source.id !== target.id &&
    canMerge(target) &&
    canMerge(source) &&
    source.messages.length > 0 &&
    !source.transcript.some(isSummary)
  )
}

/**
 * The chat that results from adding `source` at the end of `target`. Title, model and settings are the target's.
 *
 * @param target the chat that stays
 * @param source the chat to add, left untouched
 * @param now the time of the merge
 * @returns the new target
 */
export function mergedChat(target: Conversation, source: Conversation, now: number): Conversation {
  const messages = structuredClone(source.messages)
  closeCards(messages)
  // The count of the tokens in mind is stale: the next answer counts again.
  const { contestoToken: _stale, ...kept } = target
  return {
    ...kept,
    // The added chat goes to the bin: if it was kept from expiring, its messages still are.
    ...(source.fissata ? { fissata: true } : {}),
    updatedAt: now,
    messages: [...target.messages, ...messages],
    transcript: [...target.transcript, ...structuredClone(source.transcript)]
  }
}

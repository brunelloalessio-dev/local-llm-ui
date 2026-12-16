// What survives an answer cut by a crash, a forced quit or a computer that switched off: the chat is saved
// every `REPLY_SAVE_EVERY_MS` while the answer is written, and a small mark next to the chats says which
// answer was being written. At the next start an answer still marked is closed as interrupted, so it shows
// «Continue» instead of an answer that looks finished. The mark holds ids and positions, never any text.
import { app } from 'electron'
import { readFileSync, renameSync, rmSync, writeFileSync } from 'fs'
import { join } from 'path'
import { REPLY_SAVE_EVERY_MS } from '../../shared/limits'
import type { Conversation, UiMessage } from '../../shared/types'
import { isObject } from '../../shared/validate'
import { computerTexts } from '../language'
import { getConversation, saveConversation } from '../store'
import { isLocked } from '../storage/dataKey'
import { writing } from './running'

/** The answer being written, and where its last round starts: enough to keep its text as `keepPartial` does. */
type Mark = { conversationId: string; messageId: string; roundStart: number; openRound: number | null }

/** The parts of a reply that say where it stands. */
type Progress = { conversation: Conversation; draft: UiMessage; roundStart: number; openRound: number | null }

/** When the answer being written was last saved. */
let savedAt = 0

/** @returns the file of the mark, next to the chats */
const markFile = (): string => join(app.getPath('userData'), 'reply-in-progress.json')

/**
 * Says which answer is being written, and how far its rounds have gone. Written through a temporary file;
 * a failure only means a crash would not be recognised.
 *
 * @param mark - the answer and its positions
 */
export function markUnfinished(mark: Mark): void {
  savedAt = Date.now()
  try {
    writeFileSync(`${markFile()}.tmp`, JSON.stringify(mark))
    renameSync(`${markFile()}.tmp`, markFile())
  } catch {
    // Nothing to do: the answer itself is saved anyway.
  }
}

/**
 * Saves the chat as it is now and notes where the answer stands, so that both match after a crash.
 *
 * @param live - the reply
 */
export function saveProgress(live: Progress): void {
  saveConversation(live.conversation)
  markUnfinished({
    conversationId: live.conversation.id,
    messageId: live.draft.id,
    roundStart: live.roundStart,
    openRound: live.openRound
  })
}

/** @returns true when the answer being written has not been saved for `REPLY_SAVE_EVERY_MS` */
export const progressDue = (): boolean => Date.now() - savedAt >= REPLY_SAVE_EVERY_MS

/** Saves the answer being written, if there is one: Fioca is quitting and the next start closes it. */
export function saveBeforeQuit(): void {
  try {
    writing?.save?.()
  } catch {
    // Quitting goes on: the last periodic save is still there.
  }
}

/**
 * Forgets the mark: the answer ended, well or with an error, or was stopped. With an id, only the mark of that
 * answer goes: a later answer that already put its own mark keeps it.
 * * Only one answer is written at a time (`startChat` stops the one before), so one mark is enough.
 *
 * @param messageId - the answer that ended; without it the mark goes whatever it says
 */
export function clearUnfinished(messageId?: string): void {
  if (messageId !== undefined && readMark()?.messageId !== messageId) return
  rmSync(markFile(), { force: true })
}

/**
 * Reads the mark left by the last launch, checking its shape.
 *
 * @returns the mark, or null when there is none or it makes no sense
 */
function readMark(): Mark | null {
  try {
    const value: unknown = JSON.parse(readFileSync(markFile(), 'utf8'))
    if (!isObject(value) || typeof value.conversationId !== 'string' || typeof value.messageId !== 'string') return null
    const roundStart = Number.isInteger(value.roundStart) ? (value.roundStart as number) : 0
    const openRound = Number.isInteger(value.openRound) ? (value.openRound as number) : null
    return { conversationId: value.conversationId, messageId: value.messageId, roundStart, openRound }
  } catch {
    return null
  }
}

/**
 * At start, closes the answer a previous launch left half written: what it wrote stays, the model's context
 * gets it as `keepPartial` would have, and it is marked as cut by an error, so «Continue» carries it on.
 * ! With the chats locked nothing is written: the mark waits for a launch that can read them.
 *
 * @returns true when an answer was closed
 */
export function recoverUnfinished(): boolean {
  if (isLocked()) return false
  const mark = readMark()
  rmSync(markFile(), { force: true })
  if (!mark) return false
  const conversation = getConversation(mark.conversationId)
  const message = conversation?.messages.find((item) => item.id === mark.messageId)
  // An answer that ended (well, with an error, or stopped) before the mark was removed is left alone.
  if (!conversation || !message || message.role !== 'assistant' || message.error || message.paused) return false
  if (conversation.messages.at(-1)?.id !== message.id) return false
  if (mark.openRound !== null && mark.openRound <= conversation.transcript.length)
    conversation.transcript.length = mark.openRound
  const partial = message.content.slice(Math.min(mark.roundStart, message.content.length))
  if (partial.trim()) conversation.transcript.push({ role: 'assistant', content: partial })
  message.error = computerTexts().errors.closedWhileWriting
  if (message.content.trim() || message.traces?.length) message.paused = 'error'
  saveConversation(conversation)
  return true
}

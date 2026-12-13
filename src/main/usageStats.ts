import { app } from 'electron'
import { readFileSync, renameSync, rmSync, writeFileSync } from 'fs'
import { join } from 'path'
import {
  addUse,
  readUseLog,
  summarizeUse,
  type ModelVotes,
  type UsageSummary,
  type UseEntry
} from '../shared/usageStats'
import { sortedConversations } from './store'

/** The log, read from disk the first time it is needed. */
let log: UseEntry[] | null = null

/** @returns the file next to the chats; a test copy has its own folder, so its own log */
const logFile = (): string => join(app.getPath('userData'), 'uso.json')

/** @returns the log in memory, read from disk once; an unreadable file counts as empty */
function current(): UseEntry[] {
  if (log) return log
  try {
    log = readUseLog(JSON.parse(readFileSync(logFile(), 'utf8')))
  } catch {
    log = []
  }
  return log
}

/**
 * Writes the log through a temporary file, so that a crash never leaves it half written.
 * A failure is not worth stopping a reply for: the next answer writes it again.
 */
function save(): void {
  try {
    const target = logFile()
    writeFileSync(`${target}.tmp`, JSON.stringify(current()))
    renameSync(`${target}.tmp`, target)
  } catch {
    // The numbers are a convenience, not data to protect.
  }
}

/**
 * Remembers one finished answer: which model, how long it took, how full the context was.
 * No text is kept.
 *
 * @param model - the model that wrote it
 * @param ms - how long the model took, in milliseconds
 * @param token - tokens of the chat when the answer ended, if the server counts them
 */
export function recordUse(model: string, ms: number, token: number | undefined): void {
  log = addUse(current(), { at: Date.now(), model, ms: Math.max(0, Math.round(ms)), token: token ?? 0 })
  save()
}

/**
 * The votes on the answers still in the chats, by model.
 *
 * @returns the count of good and bad votes per model, with the reasons of the bad ones
 */
function votesByModel(): ModelVotes {
  const votes: ModelVotes = {}
  for (const chat of sortedConversations())
    for (const message of chat.messages) {
      if (!message.feedback || !message.modello) continue
      const row = (votes[message.modello] ??= { good: 0, bad: 0 })
      row[message.feedback] += 1
      if (message.feedback === 'bad' && message.feedbackReason) {
        const reasons = (row.reasons ??= {})
        reasons[message.feedbackReason] = (reasons[message.feedbackReason] ?? 0) + 1
      }
    }
  return votes
}

/** @returns the summary shown in the Settings */
export const usageSummary = (): UsageSummary => summarizeUse(current(), votesByModel(), Date.now())

/**
 * Forgets the log. The votes stay: they are on the answers, in the chats.
 *
 * @returns the summary, now without answers
 */
export function clearUsage(): UsageSummary {
  log = []
  rmSync(logFile(), { force: true })
  return usageSummary()
}

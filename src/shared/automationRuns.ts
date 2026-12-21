import { RUN_PREVIEW_MAX, type RunRecord } from './automationLog'

/** The little a chat needs to be listed as one run of an automation. */
type RunSource = {
  id: string
  automationId?: string
  createdAt: number
  updatedAt: number
  messages: { role: string; content: string; error?: string }[]
}

/** One run of an automation, as the history shows it. */
export type RunLine = {
  /** The chat to open. Missing when the attempt kept none, or it was deleted. */
  chatId?: string
  /** When the run started. */
  at: number
  /** How long the answer took to write, in milliseconds. */
  durationMs: number
  /** The answer ended with an error. */
  failed: boolean
  /** The first words of the answer. */
  preview: string
  /** It never started, and why. */
  missed?: RunRecord['missed']
  /** The last thing that happened is a missed run: it can be made now. */
  canRunNow?: true
}

/**
 * The runs of an automation, newest first. They come from the history the computer keeps, so a
 * failed attempt that was retried and a deleted chat still show. Chats written before the history
 * existed, and runs made with «Prova ora», are added from the chats themselves.
 *
 * @param chats the chats on this computer
 * @param automationId which automation
 * @param log the history kept with the automation
 * @param max how many runs to give back
 * @returns the runs, newest first
 * @example automationRuns([], 'digest') // []
 */
export function automationRuns(chats: RunSource[], automationId: string, log: RunRecord[] = [], max = 10): RunLine[] {
  const alive = new Set(chats.map((chat) => chat.id))
  const known = new Set(log.map((record) => record.chatId))
  const fromLog: RunLine[] = log.map((record) => ({
    ...record,
    // A deleted chat has nothing to open.
    chatId: record.chatId && alive.has(record.chatId) ? record.chatId : undefined
  }))
  const fromChats: RunLine[] = chats
    .filter((chat) => chat.automationId === automationId && !known.has(chat.id))
    .map((chat) => {
      const answer = [...chat.messages].reverse().find((message) => message.role === 'assistant')
      return {
        chatId: chat.id,
        at: chat.createdAt,
        durationMs: Math.max(0, chat.updatedAt - chat.createdAt),
        failed: Boolean(answer?.error),
        preview: (answer?.content ?? '').replace(/\s+/g, ' ').trim().slice(0, RUN_PREVIEW_MAX)
      }
    })
  const lines = [...fromLog, ...fromChats].sort((left, right) => right.at - left.at).slice(0, max)
  return lines.map((line, place) => (place === 0 && line.missed ? { ...line, canRunNow: true } : line))
}

/**
 * A duration in words a person reads at a glance.
 *
 * @param ms milliseconds
 * @returns for example `45 s` or `3 min`
 */
export function shortDuration(ms: number): string {
  const seconds = Math.round(ms / 1000)
  return seconds < 90 ? `${seconds} s` : `${Math.round(seconds / 60)} min`
}

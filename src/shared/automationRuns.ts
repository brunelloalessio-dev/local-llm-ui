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
  chatId: string
  /** When the run started. */
  at: number
  /** How long the answer took to write, in milliseconds. */
  durationMs: number
  /** The answer ended with an error. */
  failed: boolean
  /** The first words of the answer. */
  preview: string
}

/** How many characters of the answer the line keeps. */
const PREVIEW = 110

/**
 * The runs of an automation, newest first. They are read from the chats it wrote, so «Prova ora»
 * counts too; an attempt that failed and was retried leaves no chat and is not listed.
 *
 * @param chats the chats on this computer
 * @param automationId which automation
 * @param max how many runs to give back
 * @returns the runs, newest first
 * @example automationRuns([], 'digest') // []
 */
export function automationRuns(chats: RunSource[], automationId: string, max = 10): RunLine[] {
  return chats
    .filter((chat) => chat.automationId === automationId)
    .sort((left, right) => right.createdAt - left.createdAt)
    .slice(0, max)
    .map((chat) => {
      const answer = [...chat.messages].reverse().find((message) => message.role === 'assistant')
      return {
        chatId: chat.id,
        at: chat.createdAt,
        durationMs: Math.max(0, chat.updatedAt - chat.createdAt),
        failed: Boolean(answer?.error),
        preview: (answer?.content ?? '').replace(/\s+/g, ' ').trim().slice(0, PREVIEW)
      }
    })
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

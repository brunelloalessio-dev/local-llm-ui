import { Play } from 'lucide-react'
import { useAnswer } from './answerView'

/**
 * Under the last answer, when it was cut short (Stop, step limit or an error): why, and the buttons that go on. The
 * button sends a message like any other, shown in the chat. Reads the answer from its context.
 *
 * @returns the line, or nothing
 */
export function ContinueReply() {
  const { streaming, message, canRetry, latest, commands, labels } = useAnswer()
  if (streaming || !canRetry || !latest || !message.paused) return null
  return (
    <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-white/70">
      <span>
        {message.paused === 'limit'
          ? labels.pausedLimit
          : message.paused === 'error'
            ? labels.pausedError
            : labels.pausedStopped}
      </span>
      <button
        type="button"
        onClick={() => commands.onFollowUp(labels.carryOn)}
        className="min-h-9 py-1 text-sm tono flex items-center gap-1.5 rounded-full px-3 "
      >
        <Play size={12} aria-hidden="true" />
        {labels.carryOn}
      </button>
      <button
        type="button"
        onClick={() => commands.onFollowUp(labels.carryOnSummaryMessage)}
        className="text-white min-h-9 py-1 text-sm rounded-full px-3 hover:bg-white/10"
      >
        {labels.carryOnSummary}
      </button>
    </div>
  )
}

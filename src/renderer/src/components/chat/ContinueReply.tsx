import { Play } from 'lucide-react'
import { useAnswer } from './answerView'

/**
 * Under the last answer, when it was cut short: why it stopped and the button that goes on. The
 * button sends a message like any other, shown in the chat. Reads the answer from its context.
 *
 * @returns the line, or nothing
 */
export function ContinueReply() {
  const { streaming, message, canRetry, latest, commands, labels } = useAnswer()
  if (streaming || !canRetry || !latest || !message.paused) return null
  return (
    <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-white/60">
      <span>{message.paused === 'limit' ? labels.pausedLimit : labels.pausedStopped}</span>
      <button
        type="button"
        onClick={() => commands.onFollowUp(labels.carryOn)}
        className="tono flex items-center gap-1.5 rounded-full px-3 py-1.5"
      >
        <Play size={12} aria-hidden="true" />
        {labels.carryOn}
      </button>
    </div>
  )
}

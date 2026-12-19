import { useAnswer } from './answerView'

/**
 * The retry button of an answer that came back empty.
 *
 * @returns the button, or nothing
 */
export function RetryEmpty() {
  const { streaming, message, canRetry, commands, labels } = useAnswer()
  // A plan waiting for a yes, or a question with buttons, has no text and is not an empty answer.
  if (streaming || message.content || message.plan?.state || message.choice || !canRetry) return null
  return (
    <button
      type="button"
      onClick={() => commands.onRetryLast()}
      className="min-h-9 py-1 mt-2 rounded-lg px-2 text-sm text-white hover:bg-white/10"
    >
      {labels.retry}
    </button>
  )
}

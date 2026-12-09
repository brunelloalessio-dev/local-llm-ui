import { useAnswer } from './answerView'

/**
 * The retry button of an answer that came back empty.
 *
 * @returns the button, or nothing
 */
export function RetryEmpty() {
  const { streaming, message, canRetry, commands, labels } = useAnswer()
  if (streaming || message.content || !canRetry) return null
  return (
    <button
      type="button"
      onClick={() => commands.onRetryLast()}
      className="mt-2 rounded-lg px-2 py-1 text-xs text-white/55 hover:bg-white/10 hover:text-white"
    >
      {labels.retry}
    </button>
  )
}

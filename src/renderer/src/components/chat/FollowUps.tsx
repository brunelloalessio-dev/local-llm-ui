import { useAnswer } from './answerView'

/**
 * The follow-up questions under the latest version of an answer.
 *
 * @returns the buttons, or nothing
 */
export function FollowUps() {
  const { canRetry, latest, message, commands } = useAnswer()
  if (!canRetry || !latest || !message.seguiti?.length) return null
  return (
    <div className="mt-4 flex flex-col items-start gap-2.5">
      {message.seguiti.map((followUp) => (
        <button
          key={followUp}
          type="button"
          onClick={() => commands.onFollowUp(followUp)}
          className="max-w-full rounded-2xl border border-white/10 px-3 py-2 text-left text-sm text-white/75 hover:bg-white/10"
        >
          {followUp}
        </button>
      ))}
    </div>
  )
}

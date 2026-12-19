import { useAnswer } from './answerView'

/**
 * The question the model asked with buttons, under its answer. A tap sends the choice as the next
 * message, like a follow-up question. Once the person has written, only the question stays.
 * ? A plain placeholder: the look waits for the proposals of the graphic rules.
 *
 * @returns the question and, while it is the last message, its choices; or nothing
 */
export function ChoiceCard() {
  const { canRetry, message, commands } = useAnswer()
  const choice = message.choice
  if (!choice) return null
  return (
    <div className="mt-4 space-y-2.5">
      <p className="text-sm font-semibold">{choice.question}</p>
      {canRetry && (
        <div className="flex flex-wrap gap-2.5">
          {choice.options.map((option) => (
            <button
              key={option}
              type="button"
              onClick={() => commands.onFollowUp(option)}
              className="rounded-2xl border border-white/10 px-3 py-2 text-left text-sm text-white hover:bg-white/10"
            >
              {option}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

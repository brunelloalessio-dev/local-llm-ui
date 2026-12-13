import { errorActions, errorKind, type ErrorAction } from '../../../../shared/errorAdvice'
import { useLanguage } from '../../language'
import { useAnswer } from './answerView'
import { useChatAlerts } from './conversation'

/**
 * Under an answer that ended with an error: what happened, in red, and for the last answer what can be
 * done about it, with one or two buttons (try again, new chat, summarise the chat, open the settings).
 * Reads the answer from its context.
 *
 * @returns the card, or nothing when the answer has no error
 */
export function ErrorCard() {
  const { shown, streaming, latest, canRetry, message, commands } = useAnswer()
  const { onFix } = useChatAlerts()
  const t = useLanguage().testi.reliability
  if (!shown.error) return null
  // * Only the last answer can still be acted on: an old error just stays written.
  const live = !streaming && latest && canRetry
  const kind = errorKind(shown.error)
  const actions = live ? errorActions(kind, { canFix: Boolean(onFix), paused: message.paused === 'error' }) : []
  const run: Record<ErrorAction, () => void> = {
    retry: () => commands.onRetryLast(),
    newChat: commands.onNew,
    compact: commands.onCompact,
    settings: () => onFix?.()
  }
  return (
    <div className="mt-3 rounded-xl border border-white/10 bg-raised px-4 py-3">
      <p className="text-sm leading-6 text-red-300">{shown.error}</p>
      {live && (
        <p className="mt-1 text-xs leading-5 text-white/70">
          <span className="text-white/70">{t.whatToDo}:</span> {t.advice[kind]}
        </p>
      )}
      {actions.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-2">
          {actions.map((action, index) => (
            <button
              key={action}
              type="button"
              onClick={run[action]}
              className={`btn ${index === 0 ? 'btn-outline' : 'btn-ghost'}`}
            >
              {t.actions[action]}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

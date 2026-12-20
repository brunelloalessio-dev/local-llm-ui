import { Fragment, useState } from 'react'
import {
  errorActions,
  errorKind,
  failuresInARow,
  lastRequestKind,
  sameKindFailedBefore,
  FAILURES_IN_A_ROW,
  type ErrorAction
} from '../../../../shared/errorAdvice'
import { smallerModel } from '../../../../shared/modelFallback'
import { whyNoReply, type NoReplyCause } from '../../../../shared/whyNoReply'
import { useLanguage } from '../../language'
import { useAnswer } from './answerView'
import { useChatAlerts, useOpenChat } from './conversation'

/**
 * Under an answer that ended with an error: what happened, in red, and for the last answer what can be
 * done about it, with one or two buttons (try again, new chat, summarise the chat, open the settings).
 * After the same model failed again and again, one more: try again with a smaller model kept here.
 * Reads the answer and the chat from their contexts.
 *
 * @returns the card, or nothing when the answer has no error
 */
export function ErrorCard() {
  const { shown, streaming, latest, canRetry, message, commands } = useAnswer()
  const { onFix } = useChatAlerts()
  const { conversation, status } = useOpenChat()
  const t = useLanguage().testi.reliability
  // undefined: not asked yet; null: asking now.
  const [cause, setCause] = useState<NoReplyCause | null | undefined>(undefined)
  if (!shown.error) return null
  // * Only the last answer can still be acted on: an old error just stays written.
  const live = !streaming && latest && canRetry
  const kind = errorKind(shown.error)
  const actions = live ? errorActions(kind, { canFix: Boolean(onFix), paused: message.paused === 'error' }) : []
  const model = conversation?.model ?? ''
  const struggling =
    live && kind !== 'offline' && failuresInARow(conversation?.messages ?? [], model) >= FAILURES_IN_A_ROW
  const sameKind = live ? sameKindFailedBefore(conversation?.messages ?? [], model) : null
  const coding = Boolean(conversation?.repoId)
  const need = lastRequestKind(conversation?.messages ?? [], { coding, web: Boolean(conversation?.webSearch) })
  const smaller = struggling ? smallerModel(status, model, coding, need) : null
  const run: Record<ErrorAction, () => void> = {
    retry: () => commands.onRetryLast(),
    newChat: commands.onNew,
    compact: commands.onCompact,
    settings: () => onFix?.()
  }
  const check = () => {
    setCause(null)
    void window.lume
      .ollamaStatus()
      .then((now) => setCause(whyNoReply(now, model)))
      // The computer itself does not answer (a phone with the computer off): the same cause as a closed server.
      .catch(() => setCause('closed'))
  }
  const smallerButton = smaller && (
    <button type="button" onClick={() => commands.onRetryLast(smaller)} className="btn btn-outline">
      {t.retrySmaller(smaller)}
    </button>
  )
  return (
    <div className="mt-3 rounded-xl border border-white/10 bg-raised px-4 py-3">
      <p className="text-sm leading-6 text-red-300">{shown.error}</p>
      {live && (
        <p className="mt-1 text-xs leading-5 text-white/70">
          <span className="text-white/70">{t.whatToDo}:</span> {t.advice[kind]}
          {sameKind && <span className="block">{t.kindFailed[sameKind]}</span>}
        </p>
      )}
      {cause && (
        <p className="mt-1 text-xs leading-5 text-white/70">
          {cause === 'missing' || cause === 'tight' ? t.cause[cause](model) : t.cause[cause]}
        </p>
      )}
      {(actions.length > 0 || smaller || (live && kind !== 'context')) && (
        <div className="mt-2 flex flex-wrap gap-2">
          {actions.map((action, index) => (
            <Fragment key={action}>
              <button
                type="button"
                onClick={run[action]}
                className={`btn ${index === 0 ? 'btn-outline' : 'btn-ghost'}`}
              >
                {t.actions[action]}
              </button>
              {/* The smaller model right after the first way out: it is the advice after errors in a row. */}
              {index === 0 && smallerButton}
            </Fragment>
          ))}
          {actions.length === 0 && smallerButton}
          {live && kind !== 'context' && (
            <button type="button" onClick={check} disabled={cause === null} className="btn btn-ghost">
              {cause === null ? t.checking : t.check}
            </button>
          )}
        </div>
      )}
    </div>
  )
}

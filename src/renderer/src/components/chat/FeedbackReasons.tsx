import { useState } from 'react'
import { FEEDBACK_REASONS, type FeedbackReason } from '../../../../shared/feedback'
import { useLanguage } from '../../language'
import { useAnswer } from './answerView'
import { CHIP } from './ToolbarMenu'

/**
 * After the last answer is marked as «to improve»: four chips that say why (wrong, made up, too long,
 * no tools). The reason stays on this computer and is counted in «How the models are doing».
 * Reads the answer from its context.
 *
 * @returns the chips, a short thanks once one is picked, or nothing
 */
export function FeedbackReasons() {
  const { message, streaming, conversation } = useAnswer()
  const t = useLanguage().testi.reliability
  const [saved, setSaved] = useState(false)
  const last = conversation?.messages.at(-1)?.id === message.id
  if (streaming || message.feedback !== 'bad' || !last) return null
  if (message.feedbackReason) return saved ? <p className="mt-2 text-xs text-white/60">{t.reasonSaved}</p> : null
  /** Saves the reason with the mark. */
  const pick = (reason: FeedbackReason) => {
    setSaved(true)
    void window.lume.valutaRisposta(conversation?.id ?? '', message.id, 'bad', reason)
  }
  return (
    <div className="mt-2 flex flex-wrap items-center gap-1.5">
      <span className="mr-1 text-xs text-white/60">{t.whyBad}</span>
      {FEEDBACK_REASONS.map((reason) => (
        <button key={reason} type="button" className={CHIP} onClick={() => pick(reason)}>
          {t.reasons[reason]}
        </button>
      ))}
    </div>
  )
}

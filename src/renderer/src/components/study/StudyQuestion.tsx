import { useState } from 'react'
import { STUDY_REPLY_MAX } from '../../../../shared/limits'
import type { StudyCard } from '../../../../shared/studyCards'
import { useLanguage } from '../../language'
import { StudyCheck } from '../chat/StudyCheck'

/**
 * One study card: the question, a place to write the answer if one likes, then the right answer with what was missing,
 * and «I knew it» or «Review again». ! Its caller gives it a new `key` for each card, so that it starts closed.
 *
 * @param props.card the question and its answer
 * @param props.note a line under the buttons once the answer is seen
 * @param props.onAnswer called with whether the person knew it
 * @returns the card, without a frame
 */
export function StudyQuestion({
  card,
  note,
  onAnswer
}: {
  card: StudyCard
  note?: string
  onAnswer: (knew: boolean) => void
}) {
  const t = useLanguage().testi.study
  const [shown, setShown] = useState(false)
  const [typed, setTyped] = useState('')
  return (
    <>
      <p className="mt-3 break-words text-ui font-medium">{card.question}</p>
      {!shown && (
        <textarea
          value={typed}
          onChange={(event) => setTyped(event.target.value)}
          maxLength={STUDY_REPLY_MAX}
          rows={2}
          aria-label={t.replyLabel}
          placeholder={t.replyLabel}
          className="field mt-3 w-full resize-y"
        />
      )}
      {shown && typed.trim() && <StudyCheck expected={card.answer} given={typed} question={card.question} />}
      {shown && <p className="mt-2 whitespace-pre-wrap break-words text-sm">{card.answer}</p>}
      <div className="mt-3 flex flex-wrap gap-2">
        {shown ? (
          <>
            <button type="button" onClick={() => onAnswer(true)} className="btn btn-solid">
              {t.knew}
            </button>
            <button type="button" onClick={() => onAnswer(false)} className="btn btn-ghost">
              {t.again}
            </button>
          </>
        ) : (
          <button type="button" onClick={() => setShown(true)} className="btn btn-outline">
            {typed.trim() ? t.check : t.show}
          </button>
        )}
      </div>
      {shown && note && <p className="mt-2 text-xs text-white/70">{note}</p>}
    </>
  )
}

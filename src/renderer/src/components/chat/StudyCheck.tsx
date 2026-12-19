import { missingPoints } from '../../../../shared/studyAnswer'
import { useLanguage } from '../../language'

/**
 * The correction of a written answer on a study card: what was written, then the words of the card's
 * answer that were missing, or a line saying everything was there. Done here, word by word.
 *
 * @param props.expected the answer of the card
 * @param props.given what the person wrote
 * @returns the correction
 */
export function StudyCheck({ expected, given }: { expected: string; given: string }) {
  const t = useLanguage().testi.study
  const missing = missingPoints(expected, given)
  return (
    <div className="mt-2 space-y-1 text-sm">
      <p className="whitespace-pre-wrap break-words text-white/70">{t.yours(given.trim())}</p>
      {missing.length ? (
        <p className="text-amber-100/80">{t.missing(missing.join(', '))}</p>
      ) : (
        <p className="text-emerald-400">{t.complete}</p>
      )}
    </div>
  )
}

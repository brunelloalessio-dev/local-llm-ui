import { AudioLines } from 'lucide-react'
import { useLanguage } from '../../language'
import { Sheet } from '../common/Sheet'
import { StudyProgress } from './StudyProgress'
import { StudyQuestion } from './StudyQuestion'
import { useStudyDay } from './useStudyDay'

/**
 * «Carte di oggi» (proposal A of 23/12/2026): the study cards of all the chats in one deck, one at a time, with two
 * buttons. When each comes back is worked out by the computer.
 *
 * @param props.onAloud asks them by voice instead
 * @returns the sheet
 */
export function StudySheet({ onAloud }: { onAloud: () => void }) {
  const t = useLanguage().testi.study
  const { round, failed, answer, review } = useStudyDay()
  const card = round?.cards[round.at]
  const total = round?.cards.length ?? 0
  return (
    <Sheet title={t.today}>
      <div className="text-sm" aria-live="polite">
        {failed && <p className="text-red-300">{t.unreachable}</p>}
        {!round && !failed && <p className="text-white/70">{t.loading}</p>}
        {round && card && (
          <>
            <p className="flex gap-3 text-xs text-white/70">
              <span className="min-w-0 flex-1 truncate">{t.fromChat(card.title)}</span>
              <span className="tabular-nums">{t.position(round.at + 1, total)}</span>
            </p>
            <StudyProgress at={round.at + 1} total={total} />
            <StudyQuestion
              key={`${round.again} ${round.at}`}
              card={card}
              note={round.again ? undefined : t.away(card.days)}
              onAnswer={answer}
            />
            {/* The ears are those of the Mac, which work without network: elsewhere there are none. */}
            {window.lume.voice && (
              <div className="mt-4 border-t border-white/10 pt-3">
                <button type="button" className="btn btn-ghost -ml-3.5 gap-2" onClick={onAloud}>
                  <AudioLines size={16} strokeWidth={1.75} aria-hidden="true" /> {t.voice.title}
                </button>
              </div>
            )}
          </>
        )}
        {round && !card && (
          <>
            <p className="text-ui">{total ? t.done(total - round.missed.length, total) : t.none}</p>
            {round.missed.length > 0 && (
              <button type="button" onClick={review} className="btn btn-solid mt-3">
                {t.review(round.missed.length)}
              </button>
            )}
          </>
        )}
      </div>
    </Sheet>
  )
}

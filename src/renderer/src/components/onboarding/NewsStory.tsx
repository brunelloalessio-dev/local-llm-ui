import { useEffect, useState, type CSSProperties } from 'react'
import { useLanguage } from '../../language'
import { useCloseSheet } from '../common/closeSheet'
import { Sheet } from '../common/Sheet'
import { rememberNewsSeen } from '../../app/newsSeen'
import { NEWS_EDITION } from '../../../../shared/whatsNew'
import { StoryCode } from './StoryCode'
import { StoryLock } from './StoryLock'

/** How many cards the story has. */
const CARDS = 3

/**
 * What is new in 2.0, told in three cards that slide: «2.0» drawn by a line, twelve words that fall and
 * close into a lock, a repository with a change waiting for a yes. Each card plays its animation when it
 * comes in; with «Less motion» every card is still and complete. Arrows of the keyboard move too.
 * No props: texts from the language, closing from `useCloseSheet`.
 *
 * @returns the sheet
 */
export function NewsStory() {
  const all = useLanguage().testi.news
  const t = all.story
  const close = useCloseSheet()
  const [at, setAt] = useState(0)
  useEffect(() => rememberNewsSeen(NEWS_EDITION), [])
  useEffect(() => {
    /** Left and right arrows change card, as on a slide show. */
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'ArrowRight') setAt((n) => Math.min(CARDS - 1, n + 1))
      if (event.key === 'ArrowLeft') setAt((n) => Math.max(0, n - 1))
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])
  const last = at === CARDS - 1
  return (
    <Sheet title={all.title}>
      <div className="relative overflow-hidden" aria-live="polite">
        <div className="storia-binario flex" style={{ transform: `translateX(${-at * 100}%)` } as CSSProperties}>
          <section aria-hidden={at !== 0} className={`storia-scheda ${at === 0 ? 'storia-on' : ''}`}>
            <svg className="storia-due" width="220" height="104" viewBox="0 0 220 104" aria-hidden="true">
              <text x="110" y="88" textAnchor="middle" fontSize="96" fontWeight="800">
                2.0
              </text>
            </svg>
            <h3 className="text-2xl font-semibold tracking-tight">{t.kicker}</h3>
            <p className="max-w-sm text-sm text-white/70">{t.intro}</p>
          </section>
          <section aria-hidden={at !== 1} className={`storia-scheda ${at === 1 ? 'storia-on' : ''}`}>
            <StoryLock />
            <h3 className="text-2xl font-semibold tracking-tight">{t.lockTitle}</h3>
            <p className="max-w-sm text-sm text-white/70">{t.lockText}</p>
          </section>
          <section aria-hidden={at !== 2} className={`storia-scheda ${at === 2 ? 'storia-on' : ''}`}>
            <StoryCode />
            <h3 className="text-2xl font-semibold tracking-tight">{t.codeTitle}</h3>
            <p className="max-w-sm text-sm text-white/70">{t.codeText}</p>
          </section>
        </div>
      </div>
      <div className="mt-2 flex justify-center gap-1.5" role="img" aria-label={t.place(at + 1, CARDS)}>
        {Array.from({ length: CARDS }, (_, n) => (
          <i key={n} className={`storia-punto ${n === at ? 'storia-punto-on' : ''}`} />
        ))}
      </div>
      <div className="mt-4 flex justify-between gap-2 pb-[env(safe-area-inset-bottom)]">
        <button
          type="button"
          disabled={at === 0}
          onClick={() => setAt(at - 1)}
          className="btn btn-ghost disabled:invisible"
        >
          {t.back}
        </button>
        <button type="button" autoFocus onClick={() => (last ? close() : setAt(at + 1))} className="btn btn-solid">
          {last ? t.start : t.next}
        </button>
      </div>
    </Sheet>
  )
}

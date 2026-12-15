import { useEffect, useState, type CSSProperties } from 'react'
import { useLanguage } from '../../language'
import { splashLeft } from '../../splash'
import { useCloseSheet } from '../common/closeSheet'
import { Mark } from '../common/Mark'
import { NewsMark } from './NewsMark'
import { Sheet } from '../common/Sheet'
import { newsSeenBefore, rememberNewsSeen } from '../../app/newsSeen'
import { NEWS_EDITION, newsCutOff, newsToShow } from '../../../../shared/whatsNew'

const RELEASES_URL = 'https://github.com/brunelloalessio-dev/local-llm-ui/releases'

/**
 * What is new after an update, as a timeline: a rail draws itself, and each line comes in with its round icon,
 * one after the other (about half a second in all), then the button. Skipped updates show one label per version.
 * With no props: texts from the language, closing from `useCloseSheet`.
 * With «reduce motion» nothing moves (see the media query in overlays.css).
 *
 * @returns the sheet
 */
export function WhatsNew() {
  const t = useLanguage().testi.news
  const close = useCloseSheet()
  const [seen] = useState(newsSeenBefore)
  const editions = newsToShow(t.editions, seen)
  // Shown once: reopened from Settings in the same run, it tells the latest edition alone.
  useEffect(() => rememberNewsSeen(NEWS_EDITION), [])
  // One running number gives each line its turn, across editions: an edition's label shares its first line's.
  const starts = editions.map((_, index) =>
    editions.slice(0, index).reduce((sum, edition) => sum + edition.lines.length, 0)
  )
  const last = editions.reduce((sum, edition) => sum + edition.lines.length, 0)
  // At the opening of the app the splash screen is still on top: the candle lights when it leaves.
  const [lightUp] = useState(() => splashLeft())
  /**
   * @param n place in the sequence
   * @returns the style that delays that piece
   */
  const after = (n: number) => ({ '--n': n }) as CSSProperties
  return (
    <Sheet title={t.title}>
      <div className="relative" style={{ '--accensione': `${lightUp}ms` } as CSSProperties}>
        <div className="novita-alone pointer-events-none absolute -inset-x-5 -top-16 h-56" aria-hidden="true" />
        <div className="novita-fiamma relative flex justify-center pt-1" aria-hidden="true">
          <Mark size={38} lit />
        </div>
        <ol className="novita-filo relative mt-4 space-y-4 pl-0">
          {editions.map((edition, index) => (
            <li key={edition.v} className="space-y-4">
              {editions.length > 1 && (
                <p className="novita pl-11 text-xs font-medium text-amber-100/80" style={after(starts[index])}>
                  {edition.v}
                </p>
              )}
              <ul className="space-y-4">
                {edition.lines.map((line, place) => (
                  <li
                    key={line.text}
                    style={after(starts[index] + place)}
                    className="novita relative min-h-8 pl-11 pt-1 text-sm leading-6 text-white"
                  >
                    <NewsMark icon={line.icon} />
                    {line.text}
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ol>
        {newsCutOff(t.editions, seen) && (
          <p style={after(last)} className="novita relative mt-4 text-center text-xs text-white/70">
            <button
              type="button"
              onClick={() => void window.lume.openExternal(RELEASES_URL)}
              className="underline underline-offset-2 hover:text-white"
            >
              {t.older}
            </button>
          </p>
        )}
        <div style={after(last)} className="novita relative mt-5 flex justify-center pb-[env(safe-area-inset-bottom)]">
          <button
            type="button"
            autoFocus
            onClick={close}
            className="min-h-9 py-1 press rounded-full border border-amber-200/30 bg-amber-200/15 px-10 text-sm font-medium text-amber-100 shadow-[0_0_24px_rgba(231,163,58,0.18)] outline-none transition-colors hover:bg-amber-200/25 focus-visible:ring-2 focus-visible:ring-amber-200/50"
          >
            {t.ok}
          </button>
        </div>
      </div>
    </Sheet>
  )
}

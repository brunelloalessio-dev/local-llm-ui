import { useState, type CSSProperties } from 'react'
import { useLanguage } from '../../language'
import { splashLeft } from '../../splash'
import { useCloseSheet } from '../common/closeSheet'
import { Mark } from '../common/Mark'
import { Sheet } from '../common/Sheet'

/**
 * What is new after an update: a small candle lights, a warm halo spreads behind the lines, the lines
 * light up one after the other (about 0.7 s in all), then the button.
 * With no props: texts from the language, closing from `useCloseSheet`.
 * With «reduce motion» nothing moves (see the media query in overlays.css).
 *
 * @returns the sheet
 */
export function WhatsNew() {
  const t = useLanguage().testi.news
  const close = useCloseSheet()
  // At the opening of the app the splash screen is still on top: the candle lights when it leaves.
  const [lightUp] = useState(() => splashLeft() + 200)
  /**
   * @param n place in the sequence
   * @returns the style that delays that piece
   */
  const after = (n: number) => ({ '--n': n }) as CSSProperties
  return (
    <Sheet title={t.title}>
      <div className="relative" style={{ '--accensione': `${lightUp}ms` } as CSSProperties}>
        <div className="novita-alone pointer-events-none absolute inset-x-0 -top-2 h-40" aria-hidden="true" />
        <div className="novita-fiamma relative flex justify-center pt-1" aria-hidden="true">
          <Mark size={32} lit />
        </div>
        <ul className="relative mt-3 space-y-2">
          {t.lines.map((line, index) => (
            <li
              key={line}
              style={after(index)}
              className="novita rounded-2xl border border-white/10 bg-[#141414]/60 px-4 py-3 text-sm leading-6 text-white/85"
            >
              {line}
            </li>
          ))}
        </ul>
        <div
          style={after(t.lines.length)}
          className="novita relative mt-5 flex justify-center pb-[env(safe-area-inset-bottom)]"
        >
          <button
            type="button"
            autoFocus
            onClick={close}
            className="tono press rounded-full px-10 py-2.5 text-sm font-medium"
          >
            {t.ok}
          </button>
        </div>
      </div>
    </Sheet>
  )
}

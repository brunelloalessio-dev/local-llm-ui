import { useState, type CSSProperties } from 'react'
import { useLanguage } from '../../language'
import { splashLeft } from '../../splash'
import { useCloseSheet } from '../common/closeSheet'
import { Mark } from '../common/Mark'
import { Sheet } from '../common/Sheet'

/**
 * What is new after an update: the candle lights, the lines rise one after the other, then a button.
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
      <div style={{ '--accensione': `${lightUp}ms` } as CSSProperties}>
        <div className="si-accende flex flex-col items-center pt-2" aria-hidden="true">
          <Mark size={44} lit />
          <span className="-mt-1.5 h-9 w-5 rounded bg-[#e9e1d2]" />
        </div>
        <ul className="mt-5 space-y-2">
          {t.lines.map((line, index) => (
            <li
              key={line}
              style={after(2 + index * 2)}
              className="sorge rounded-2xl border border-white/10 px-4 py-3 text-sm leading-6 text-white/85"
            >
              {line}
            </li>
          ))}
        </ul>
        <div className="mt-5 flex justify-center pb-[env(safe-area-inset-bottom)]">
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

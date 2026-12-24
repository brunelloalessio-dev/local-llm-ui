import { useEffect, useState } from 'react'
import { dayLeft, WAX_DRAWING, waxTop } from '../../../../shared/waxCandle'
import { lessMotion } from '../../appearance'
import { useLanguage } from '../../language'
import { Hint } from '../common/Hint'
import { Mark } from '../common/Mark'
import { useNow } from '../common/useNow'
import { WaxCandle } from '../common/WaxCandle'

/** Height of the candle, wax and flame together, and side of the flame, in pixels. */
const SIZE = 96
const FLAME = 44
/** From the top of the flame's box to its foot, which stands on the wick. */
const FOOT = 41
/** How often the hour is read again. */
const READ_EVERY = 5 * 60_000
/** ! As long as the animations of `.day-candle-out` in candle.css. */
const OUT_MS = 3200

/**
 * The candle of the new chat: its wax says how much of the day is left, and a click blows it out. It smokes, then
 * lights again by itself: nothing else happens. The space it takes never changes, whatever the hour. No props.
 *
 * ! NewChatLight finds the flame through data-fiamma, tilts it through data-inclina and dims its light while
 * ! data-spenta is there.
 *
 * @returns the button with the candle
 */
export function DayCandle() {
  const words = useLanguage().testi.chat
  const left = dayLeft(new Date(useNow(READ_EVERY)))
  const [out, setOut] = useState(false)
  useEffect(() => {
    if (!out) return
    const timer = window.setTimeout(() => setOut(false), OUT_MS)
    return () => window.clearTimeout(timer)
  }, [out])

  /** Blows. While the flame is out it changes nothing, and with reduced motion the candle stays as it is. */
  const blow = () => {
    if (!lessMotion()) setOut(true)
  }
  return (
    <Hint text={words.blow}>
      <button type="button" aria-label={words.blow} onClick={blow} className="relative rounded-xl">
        <WaxCandle left={left} size={SIZE} flame={false} />
        <span
          data-fiamma
          data-spenta={out || undefined}
          className={`wax-candle-top absolute left-1/2 top-0 -ml-[22px] block h-11 w-11 ${out ? 'day-candle-out' : ''}`}
          style={{ transform: `translateY(${(waxTop(left) * SIZE) / WAX_DRAWING - FOOT}px)` }}
        >
          <span className="si-accende block">
            <span data-inclina className="block origin-[50%_80%]">
              <span className="day-candle-flame block">
                <Mark size={FLAME} lit />
              </span>
            </span>
          </span>
          {out && (
            <svg
              className="absolute inset-0 overflow-visible"
              width={FLAME}
              height={FLAME}
              viewBox="0 0 44 44"
              aria-hidden="true"
            >
              <path className="day-candle-smoke" pathLength="100" d="M22 36c-5-7 5-12 0-20s5-12 1-22 4-11 1-18" />
            </svg>
          )}
        </span>
      </button>
    </Hint>
  )
}

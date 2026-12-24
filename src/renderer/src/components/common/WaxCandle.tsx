import { WAX_DRAWING, waxHeight, waxTop } from '../../../../shared/waxCandle'

/**
 * A lit candle that is burning down: its height says how much is left, of the day or of the time to speak.
 *
 * @param props.left how much is left, from 1 (whole) to 0 (a stub, still lit)
 * @param props.size height of the drawing in pixels
 * @param props.flame false for the wax and the wick alone, where another flame stands on them
 * @returns a decorative drawing
 * @example <WaxCandle left={0.5} size={110} />
 */
export function WaxCandle({ left, size, flame = true }: { left: number; size: number; flame?: boolean }) {
  const top = waxTop(left)
  return (
    <svg width={(size * 60) / WAX_DRAWING} height={size} viewBox={`0 0 60 ${WAX_DRAWING}`} aria-hidden="true">
      <path d="M10 104h40" className="stroke-white/20" strokeWidth="3" strokeLinecap="round" />
      <rect
        x="20"
        width="20"
        rx="4"
        y={top}
        height={waxHeight(left)}
        className="wax-candle-wax"
        style={{ fill: 'rgb(var(--cream-hover))' }}
      />
      {/* Moved as one piece, so that wick and flame go down with the wax. */}
      <g className="wax-candle-top" style={{ transform: `translateY(${top}px)` }}>
        <path d="M30 0v-6" stroke="#6b665e" strokeWidth="2" />
        {flame && (
          <g className="wax-candle-flame">
            <path d="M30 -36 37 -22a8 8 0 1 1-14 0Z" fill="#e7a33a" />
            <ellipse cx="30" cy="-17" rx="2.6" ry="4.4" fill="#fff6e4" />
          </g>
        )}
      </g>
    </svg>
  )
}

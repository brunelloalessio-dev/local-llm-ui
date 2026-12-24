/** How tall the wax may be, in the units of the drawing. */
const TALL = 60

/**
 * A lit candle that is burning down: its height says how much is left, of the day or of the time to speak.
 *
 * @param props.left how much is left, from 1 (whole) to 0 (a stub, still lit)
 * @param props.size height of the drawing in pixels
 * @returns a decorative drawing
 * @example <WaxCandle left={0.5} size={110} />
 */
export function WaxCandle({ left, size }: { left: number; size: number }) {
  const wax = 8 + (TALL - 8) * Math.min(1, Math.max(0, left))
  return (
    <svg width={(size * 60) / 110} height={size} viewBox="0 0 60 110" aria-hidden="true">
      <path d="M10 104h40" className="stroke-white/20" strokeWidth="3" strokeLinecap="round" />
      <rect
        x="20"
        width="20"
        rx="4"
        y={102 - wax}
        height={wax}
        className="wax-candle-wax"
        style={{ fill: 'rgb(var(--cream-hover))' }}
      />
      {/* Moved as one piece, so that wick and flame go down with the wax. */}
      <g className="wax-candle-top" style={{ transform: `translateY(${102 - wax}px)` }}>
        <path d="M30 0v-6" stroke="#6b665e" strokeWidth="2" />
        <g className="wax-candle-flame">
          <path d="M30 -36 37 -22a8 8 0 1 1-14 0Z" fill="#e7a33a" />
          <ellipse cx="30" cy="-17" rx="2.6" ry="4.4" fill="#fff6e4" />
        </g>
      </g>
    </svg>
  )
}

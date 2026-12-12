/**
 * The small candle of an automation.
 *
 * @param props.lit whether it is lit
 * @returns a decorative drawing
 */
export function Candle({ lit }: { lit: boolean }) {
  return (
    <svg width="24" height="48" viewBox="0 0 24 48" aria-hidden="true">
      {lit ? (
        <>
          <path d="M12 1 17.3 11.6a6 6 0 1 1-10.6 0Z" fill="#e7a33a" />
          <ellipse cx="12" cy="14.6" rx="1.9" ry="3.1" fill="#fff6e4" />
        </>
      ) : (
        <path d="M12 21q0-4 2.5-6.5" fill="none" stroke="#6b665e" strokeWidth="1.8" strokeLinecap="round" />
      )}
      <rect x="5" y="22" width="14" height="25" rx="3" style={{ fill: lit ? 'rgb(var(--cream-hover))' : '#55514b' }} />
    </svg>
  )
}

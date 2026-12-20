/**
 * A tiny candle that gets shorter as the context fills up: full at 0%, a stub at 100%.
 * It turns to the amber accent when little room is left.
 *
 * @param props.percent how full the context is, from 0 to 100
 * @returns a decorative SVG; the number next to it says the same in words
 */
export function CandleMark({ percent }: { percent: number }) {
  const left = Math.min(1, Math.max(0, 1 - percent / 100))
  const body = Math.max(1.5, 8 * left)
  const top = 15 - body
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 10 16"
      className={`mr-1 inline-block h-4 w-2.5 align-text-bottom ${percent >= 80 ? 'text-accent' : ''}`}
      fill="currentColor"
    >
      <path d={`M5 ${top - 5} C7 ${top - 3} 7 ${top - 1} 5 ${top - 1} C3 ${top - 1} 3 ${top - 3} 5 ${top - 5} Z`} />
      <rect x="2" y={top} width="6" height={body} rx="0.8" />
    </svg>
  )
}

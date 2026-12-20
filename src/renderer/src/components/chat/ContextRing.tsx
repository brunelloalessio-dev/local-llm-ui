/**
 * A small ring that fills as the context fills up: empty at 0%, closed at 100%. It turns to the
 * amber accent when little room is left.
 *
 * @param props.percent how full the context is, from 0 to 100
 * @returns a decorative SVG; the button around it says the number in words
 */
export function ContextRing({ percent }: { percent: number }) {
  const radius = 6
  const circumference = 2 * Math.PI * radius
  const filled = (Math.min(100, Math.max(0, percent)) / 100) * circumference
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 16 16"
      className={`block size-4 ${percent >= 80 ? 'text-accent' : ''}`}
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
    >
      <circle cx="8" cy="8" r={radius} opacity="0.3" />
      <circle
        cx="8"
        cy="8"
        r={radius}
        strokeLinecap="round"
        strokeDasharray={`${filled} ${circumference}`}
        transform="rotate(-90 8 8)"
      />
    </svg>
  )
}

// How strongly each letter of the name shows, from bright to dim. The colour follows the theme.
const LIGHT = [1, 0.88, 0.74, 0.6, 0.48]

/**
 * The name next to the candle: the light grows dim as it moves away from the flame.
 *
 * @param props.className classes of the wrapper
 * @returns the name, read as a single word by screen readers
 */
export function FiocaName({ className }: { className: string }) {
  return (
    <span className={className}>
      <span className="sr-only">Fioca</span>
      {LIGHT.map((strength, i) => (
        <span key={strength} aria-hidden="true" style={{ color: `rgb(var(--cream) / ${strength})` }}>
          {'Fioca'[i]}
        </span>
      ))}
    </span>
  )
}

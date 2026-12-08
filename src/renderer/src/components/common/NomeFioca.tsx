// One colour for each letter of the name, from bright to dim.
const LUCE = ['#f4efe6', '#dcd7cf', '#bcb8b1', '#9a968f', '#7d7a74']

/**
 * The name next to the candle: the light grows dim as it moves away from the flame.
 *
 * @param props.className classes of the wrapper
 * @returns the name, read as a single word by screen readers
 */
export function NomeFioca({ className }: { className: string }) {
  return (
    <span className={className}>
      <span className="sr-only">Fioca</span>
      {LUCE.map((colore, i) => (
        <span key={colore} aria-hidden="true" style={{ color: colore }}>
          {'Fioca'[i]}
        </span>
      ))}
    </span>
  )
}

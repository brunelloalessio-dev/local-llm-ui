/**
 * The last two lines of what the model is thinking.
 *
 * @param props.testo all the reasoning so far
 * @returns its tail, hidden from screen readers
 */
export function Pensiero({ testo }: { testo: string }) {
  // The start moves in jumps: following every word, the lines would keep wrapping at different points.
  const da = Math.floor(Math.max(0, testo.length - 600) / 400) * 400
  return (
    <div className="pensiero ml-9 mt-1 text-xs leading-5 text-white/45" aria-hidden="true">
      <p>{testo.slice(da)}</p>
    </div>
  )
}

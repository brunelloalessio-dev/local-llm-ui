/**
 * The last two lines of what the model is thinking.
 *
 * @param props.text all the reasoning so far
 * @returns its tail, hidden from screen readers
 */
export function ThoughtTail({ text }: { text: string }) {
  // The start moves in jumps: following every word, the lines would keep wrapping at different points.
  const start = Math.floor(Math.max(0, text.length - 600) / 400) * 400
  return (
    <div className="pensiero ml-9 mt-1 text-xs leading-5 text-white/45" aria-hidden="true">
      <p>{text.slice(start)}</p>
    </div>
  )
}

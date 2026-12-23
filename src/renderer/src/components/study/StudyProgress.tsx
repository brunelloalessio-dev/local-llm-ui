/**
 * How far a round of cards has gone: a thin bar, without numbers, beside the count above it.
 *
 * @param props.at how many cards are behind, the one on screen included
 * @param props.total how many there are
 * @returns the bar
 */
export function StudyProgress({ at, total }: { at: number; total: number }) {
  return (
    <div className="mt-2 h-1 rounded-full bg-white/10" aria-hidden="true">
      <div className="h-1 rounded-full bg-white/70" style={{ width: `${(at / total) * 100}%` }} />
    </div>
  )
}

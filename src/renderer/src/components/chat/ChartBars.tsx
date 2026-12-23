import type { ChartPoint } from '../../../../shared/chart'

/**
 * Bars, one row for each point: the name, a thin bar as long as its share of the largest value, the number.
 * With `onPick` each row is a button, and the one picked stays lit.
 *
 * @param props.points the points to draw
 * @param props.format how a number is written
 * @param props.onPick called with the index of the row touched
 * @returns the rows
 */
export function ChartBars({
  points,
  format,
  onPick
}: {
  points: ChartPoint[]
  format: (value: number) => string
  onPick?: { index: number | null; pick: (index: number) => void }
}) {
  const largest = Math.max(...points.map((point) => Math.abs(point.value)), 1)
  // Grey marks the negative ones among positive ones: a chart of money going out stays in colour.
  const mixed = points.some((point) => point.value > 0)
  const row = 'grid grid-cols-[minmax(4rem,9rem)_1fr_auto] items-center gap-3 text-sm'
  return (
    <ul className={onPick ? 'space-y-0.5' : 'space-y-1.5'}>
      {points.map((point, index) => {
        const cells = (
          <>
            <span className="truncate text-white" title={point.name}>
              {point.name}
            </span>
            <span className="h-1.5 rounded-full bg-white/10" aria-hidden="true">
              <span
                className={`block h-full rounded-full ${point.value < 0 && mixed ? 'bg-white/40' : 'bg-accent'}`}
                style={{ width: `${Math.max(2, (Math.abs(point.value) / largest) * 100)}%` }}
              />
            </span>
            <span className="tabular-nums text-white">{format(point.value)}</span>
          </>
        )
        return (
          <li key={`${point.name}-${index}`} className={onPick ? '' : row}>
            {onPick ? (
              <button
                type="button"
                aria-expanded={onPick.index === index}
                onClick={() => onPick.pick(index)}
                className={`${row} min-h-9 w-full rounded-md px-1 text-left hover:bg-white/10 ${onPick.index === index ? 'bg-white/10' : ''}`}
              >
                {cells}
              </button>
            ) : (
              cells
            )}
          </li>
        )
      })}
    </ul>
  )
}

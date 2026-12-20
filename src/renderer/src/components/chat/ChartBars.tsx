import type { ChartPoint } from '../../../../shared/chart'

/**
 * Bars, one row for each point: the name, a thin bar as long as its share of the largest value, the number.
 *
 * @param props.points the points to draw
 * @param props.format how a number is written
 * @returns the rows
 */
export function ChartBars({ points, format }: { points: ChartPoint[]; format: (value: number) => string }) {
  const largest = Math.max(...points.map((point) => Math.abs(point.value)), 1)
  return (
    <ul className="space-y-1.5">
      {points.map((point, index) => (
        <li
          key={`${point.name}-${index}`}
          className="grid grid-cols-[minmax(4rem,9rem)_1fr_auto] items-center gap-3 text-sm"
        >
          <span className="truncate text-white" title={point.name}>
            {point.name}
          </span>
          <span className="h-1.5 rounded-full bg-white/10" aria-hidden="true">
            <span
              className={`block h-full rounded-full ${point.value < 0 ? 'bg-white/40' : 'bg-accent'}`}
              style={{ width: `${Math.max(2, (Math.abs(point.value) / largest) * 100)}%` }}
            />
          </span>
          <span className="tabular-nums text-white">{format(point.value)}</span>
        </li>
      ))}
    </ul>
  )
}

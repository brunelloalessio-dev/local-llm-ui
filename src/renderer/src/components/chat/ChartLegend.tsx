import type { ChartPoint } from '../../../../shared/chart'
import { shadeOf } from './chartShades'

/**
 * The rows beside a ring: for each slice its shade, name, number and share of the whole.
 *
 * @param props.points the slices, with no negative value
 * @param props.format how a number is written
 * @returns the list
 */
export function ChartLegend({ points, format }: { points: ChartPoint[]; format: (value: number) => string }) {
  const total = points.reduce((sum, point) => sum + point.value, 0)
  return (
    <ul className="min-w-0 flex-1 space-y-1">
      {points.map((point, index) => (
        <li key={`${point.name}-${index}`} className="flex items-center gap-2">
          <span
            className="size-2.5 shrink-0 rounded-full bg-accent"
            style={{ opacity: shadeOf(index) }}
            aria-hidden="true"
          />
          <span className="min-w-0 flex-1 truncate text-white">{point.name}</span>
          <span className="tabular-nums text-white">{format(point.value)}</span>
          <span className="w-10 text-right tabular-nums text-white/70">
            {total ? Math.round((point.value / total) * 100) : 0}%
          </span>
        </li>
      ))}
    </ul>
  )
}

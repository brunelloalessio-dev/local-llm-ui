import type { ChartPoint } from '../../../../shared/chart'
import { ChartLegend } from './ChartLegend'
import { shadeOf } from './chartShades'

/**
 * A ring cut in slices, with a row for each slice: the name, the number and its share. Past six slices the
 * shades repeat; the rows say which is which.
 *
 * @param props.points the points to draw; a negative value counts as zero
 * @param props.format how a number is written
 * @returns the ring and the legend
 */
export function ChartPie({ points, format }: { points: ChartPoint[]; format: (value: number) => string }) {
  const shown = points.map((point) => ({ ...point, value: Math.max(0, point.value) }))
  const total = shown.reduce((sum, point) => sum + point.value, 0)
  const radius = 15.9155
  // Where each slice starts: the shares of the ones before it.
  const starts = shown.map((_, index) =>
    shown.slice(0, index).reduce((sum, point) => sum + (point.value / total) * 100, 0)
  )
  return (
    <div className="flex items-center gap-5 text-sm">
      <svg viewBox="0 0 40 40" className="size-24 shrink-0 text-accent" aria-hidden="true">
        {shown.map((point, index) => {
          const share = (point.value / total) * 100
          return (
            <circle
              key={`${point.name}-${index}`}
              cx="20"
              cy="20"
              r={radius}
              fill="none"
              stroke="currentColor"
              strokeWidth="5"
              strokeDasharray={`${Math.max(share - 0.8, 0.2)} ${100 - Math.max(share - 0.8, 0.2)}`}
              strokeDashoffset={25 - starts[index]}
              opacity={shadeOf(index)}
            />
          )
        })}
      </svg>
      <ChartLegend points={shown} format={format} />
    </div>
  )
}

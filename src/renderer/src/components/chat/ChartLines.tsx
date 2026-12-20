import type { ChartPoint } from '../../../../shared/chart'

/**
 * A line through the points in the order written, with the first and the last name under it and the
 * smallest and the largest value beside it.
 *
 * @param props.points the points to draw
 * @param props.format how a number is written
 * @returns the line
 */
export function ChartLines({ points, format }: { points: ChartPoint[]; format: (value: number) => string }) {
  const values = points.map((point) => point.value)
  const low = Math.min(...values)
  const high = Math.max(...values)
  const span = high - low || 1
  const x = (index: number) => (points.length === 1 ? 150 : 6 + (index / (points.length - 1)) * 288)
  const y = (value: number) => 6 + (1 - (value - low) / span) * 48
  return (
    <div className="text-sm">
      <svg
        viewBox="0 0 300 60"
        className="h-24 w-full text-accent"
        role="img"
        aria-label={points.map((point) => `${point.name} ${format(point.value)}`).join(', ')}
      >
        <polyline
          points={points.map((point, index) => `${x(index)},${y(point.value)}`).join(' ')}
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinejoin="round"
          strokeLinecap="round"
          vectorEffect="non-scaling-stroke"
        />
        {points.map((point, index) => (
          <circle key={`${point.name}-${index}`} cx={x(index)} cy={y(point.value)} r="2.2" fill="currentColor" />
        ))}
      </svg>
      <div className="flex justify-between gap-3 text-white/70">
        <span className="truncate">{points[0].name}</span>
        <span className="tabular-nums">
          {format(low)} – {format(high)}
        </span>
        <span className="truncate">{points[points.length - 1].name}</span>
      </div>
    </div>
  )
}

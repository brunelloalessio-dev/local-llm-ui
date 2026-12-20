import type { ChartPoint } from '../../../../shared/chart'

/**
 * The little box that tells the value of the point under the pointer or the finger. Recharts hands it
 * whether it is active and which point it is about.
 *
 * @param props.active true while a point is pointed at
 * @param props.payload the point, as Recharts passes it
 * @param props.format how a number is written
 * @returns the box, or nothing
 */
export function ChartTip({
  active,
  payload,
  format
}: {
  active?: boolean
  payload?: readonly { payload?: ChartPoint }[]
  format?: (value: number) => string
}) {
  const point = payload?.[0]?.payload
  if (!active || !point || !format) return null
  return (
    <div className="chart-tip rounded-lg border border-white/10 bg-overlay px-2.5 py-1.5 text-xs text-white shadow-xl">
      <p>{point.name}</p>
      <p className="font-semibold tabular-nums">{format(point.value)}</p>
    </div>
  )
}

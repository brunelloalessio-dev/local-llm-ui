import { Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import type { ChartPoint } from '../../../../shared/chart'
import { lessMotion } from '../../appearance'
import { ChartTip } from './ChartTip'

/**
 * A thin amber line with its points, the names below and the numbers on the left. The value of the
 * point under the pointer or the finger shows in a box.
 *
 * @param props.points the points to draw, in order
 * @param props.format how a number is written
 * @returns the chart
 */
export function LiveLine({ points, format }: { points: ChartPoint[]; format: (value: number) => string }) {
  return (
    <div className="chart-live h-48 text-sm">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={points} margin={{ top: 8, right: 12, bottom: 0, left: 0 }}>
          <XAxis dataKey="name" axisLine={false} tickLine={false} interval="preserveStartEnd" />
          <YAxis width={48} axisLine={false} tickLine={false} tickFormatter={(value) => format(Number(value))} />
          <Tooltip content={<ChartTip format={format} />} cursor={{ className: 'chart-cursor-line' }} />
          <Line
            dataKey="value"
            type="monotone"
            strokeWidth={2}
            dot={{ r: 3 }}
            activeDot={{ r: 5 }}
            isAnimationActive={!lessMotion()}
            animationDuration={200}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  )
}

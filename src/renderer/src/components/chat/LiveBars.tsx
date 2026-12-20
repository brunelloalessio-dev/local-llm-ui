import { Bar, BarChart, Cell, LabelList, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import type { ChartPoint } from '../../../../shared/chart'
import { lessMotion } from '../../appearance'
import { ChartTip } from './ChartTip'

/** Height of one row of bars, in pixels: as tall as a line of text. */
const ROW = 28

/**
 * Bars in Fioca's style, one row for each point: the name, a thin amber bar, the number. The value
 * also shows in a box on hover or touch, and the row lights up.
 *
 * @param props.points the points to draw
 * @param props.format how a number is written
 * @returns the chart
 */
export function LiveBars({ points, format }: { points: ChartPoint[]; format: (value: number) => string }) {
  return (
    <div className="chart-live text-sm" style={{ height: points.length * ROW + 8 }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={points} layout="vertical" margin={{ top: 4, right: 64, bottom: 4, left: 0 }}>
          <XAxis type="number" hide />
          <YAxis
            type="category"
            dataKey="name"
            width={120}
            axisLine={false}
            tickLine={false}
            tick={{ className: 'chart-name' }}
          />
          <Tooltip content={<ChartTip format={format} />} cursor={{ className: 'chart-cursor' }} />
          <Bar
            dataKey="value"
            barSize={6}
            radius={3}
            background={{ className: 'chart-track' }}
            isAnimationActive={!lessMotion()}
            animationDuration={200}
          >
            {points.map((point, index) => (
              <Cell key={`${point.name}-${index}`} className={point.value < 0 ? 'chart-negative' : ''} />
            ))}
            <LabelList dataKey="value" position="right" formatter={(value) => format(Number(value))} />
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}

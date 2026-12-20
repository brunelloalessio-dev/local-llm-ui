import { Cell, Label, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts'
import type { ChartPoint } from '../../../../shared/chart'
import { lessMotion } from '../../appearance'
import { ChartLegend } from './ChartLegend'
import { shadeOf } from './chartShades'
import { ChartTip } from './ChartTip'

/**
 * A ring in shades of amber with the total in the middle, and a row for each slice. The value of the
 * slice under the pointer or the finger shows in a box.
 *
 * @param props.points the points to draw; a negative value counts as zero
 * @param props.format how a number is written
 * @returns the ring and its rows
 */
export function LivePie({ points, format }: { points: ChartPoint[]; format: (value: number) => string }) {
  const shown = points.map((point) => ({ ...point, value: Math.max(0, point.value) }))
  const total = shown.reduce((sum, point) => sum + point.value, 0)
  return (
    <div className="flex items-center gap-5 text-sm">
      <div className="chart-live size-28 shrink-0">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={shown}
              dataKey="value"
              nameKey="name"
              innerRadius="64%"
              outerRadius="100%"
              paddingAngle={2}
              startAngle={90}
              endAngle={-270}
              isAnimationActive={!lessMotion()}
              animationDuration={200}
            >
              {shown.map((point, index) => (
                <Cell key={`${point.name}-${index}`} fillOpacity={shadeOf(index)} />
              ))}
              <Label value={format(total)} position="center" className="chart-total" />
            </Pie>
            <Tooltip content={<ChartTip format={format} />} />
          </PieChart>
        </ResponsiveContainer>
      </div>
      <ChartLegend points={shown} format={format} />
    </div>
  )
}

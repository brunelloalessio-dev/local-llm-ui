import type { Chart } from '../../../../shared/chart'
import { LiveBars } from './LiveBars'
import { LiveLine } from './LiveLine'
import { LivePie } from './LivePie'

/**
 * A chart drawn with Recharts, loaded apart the first time an answer has one. While it loads, the
 * plain drawing of `ChartBlock` stands in its place.
 *
 * @param props.chart the chart the model described
 * @param props.format how a number is written
 * @returns bars, a line or a ring
 */
export function ChartLive({ chart, format }: { chart: Chart; format: (value: number) => string }) {
  if (chart.kind === 'barre') return <LiveBars points={chart.points} format={format} />
  if (chart.kind === 'linee') return <LiveLine points={chart.points} format={format} />
  return <LivePie points={chart.points} format={format} />
}

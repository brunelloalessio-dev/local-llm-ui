import { Suspense } from 'react'
import { parseChart } from '../../../../shared/chart'
import { useLanguage } from '../../language'
import { ChartBars } from './ChartBars'
import { ChartHead } from './ChartHead'
import { ChartLines } from './ChartLines'
import { ChartPie } from './ChartPie'
import { CodeBlock } from './CodeBlock'
import { LazyChartLive } from './LazyChartLive'

/**
 * A chart the model described as data in a «grafico» block, drawn by Fioca: bars, a line or a ring, with no
 * frame. A small button at the corner copies the numbers. When the data cannot be read it stays a plain
 * code block. Nothing the model wrote is run: only numbers and names are used.
 *
 * @param props.code the JSON the model wrote
 * @returns the chart, or the plain code block
 */
export function ChartBlock({ code }: { code: string }) {
  const { lingua: language, testi: all } = useLanguage()
  const chart = parseChart(code)
  if (!chart) return <CodeBlock code={code} lang="json" />
  const format = (value: number) => value.toLocaleString(language, { maximumFractionDigits: 2 })
  const Drawing = { barre: ChartBars, linee: ChartLines, torta: ChartPie }[chart.kind]
  return (
    <figure className="my-3" aria-label={chart.title || all.chat.chart}>
      <ChartHead title={chart.title} code={code} />
      <Suspense fallback={<Drawing points={chart.points} format={format} />}>
        <LazyChartLive chart={chart} format={format} />
      </Suspense>
    </figure>
  )
}

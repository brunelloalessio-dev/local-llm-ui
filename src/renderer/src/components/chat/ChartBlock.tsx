import { Suspense, useState } from 'react'
import { Copy } from 'lucide-react'
import { chartAsCsv, parseChart } from '../../../../shared/chart'
import { useLanguage } from '../../language'
import { Hint } from '../common/Hint'
import { ChartBars } from './ChartBars'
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
  const labels = all.chat
  const [copied, setCopied] = useState(false)
  const chart = parseChart(code)
  if (!chart) return <CodeBlock code={code} lang="json" />
  const format = (value: number) => value.toLocaleString(language, { maximumFractionDigits: 2 })
  const Drawing = { barre: ChartBars, linee: ChartLines, torta: ChartPie }[chart.kind]
  const copy = () => {
    void navigator.clipboard
      .writeText(chartAsCsv(chart))
      .then(() => {
        setCopied(true)
        window.setTimeout(() => setCopied(false), 1500)
      })
      // A phone page on plain http has no clipboard: the button just stays as it was.
      .catch(() => undefined)
  }
  return (
    <figure className="my-3" aria-label={chart.title || labels.chart}>
      <figcaption className="mb-2 flex items-center justify-between gap-2 text-sm text-white/70">
        <span className="min-w-0 truncate">{chart.title}</span>
        <Hint text={copied ? labels.chartCopied : labels.chartCopy}>
          <button
            type="button"
            aria-label={labels.chartCopy}
            onClick={copy}
            className="inline-flex size-9 shrink-0 items-center justify-center rounded-md text-white/70 hover:bg-white/10 hover:text-white"
          >
            <Copy size={16} aria-hidden="true" />
          </button>
        </Hint>
      </figcaption>
      <Suspense fallback={<Drawing points={chart.points} format={format} />}>
        <LazyChartLive chart={chart} format={format} />
      </Suspense>
    </figure>
  )
}

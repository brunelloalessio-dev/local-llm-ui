import { Suspense, useState } from 'react'
import { sheetChartCode, type SheetChart } from '../../../../shared/sheetChart'
import { useLanguage } from '../../language'
import { ChartBars } from './ChartBars'
import { ChartHead } from './ChartHead'
import { LazyChartLive } from './LazyChartLive'
import { SheetChartRows } from './SheetChartRows'

/**
 * A chart Fioca drew from a spreadsheet: under it, which column and how many rows made it. Touching a value shows
 * its rows under the chart (proposal A of 23/12/2026).
 *
 * @param props.chart the chart, with its rows
 * @returns the figure
 */
export function SheetChartCard({ chart }: { chart: SheetChart }) {
  const { lingua, testi } = useLanguage()
  const words = testi.sheetChart
  const [picked, setPicked] = useState<number | null>(null)
  const format = (value: number) => value.toLocaleString(lingua, { maximumFractionDigits: 2 })
  /** A month such as «2026-11» in words; anything else as it is. */
  const named = (name: string) =>
    /^\d{4}-\d{2}$/.test(name)
      ? new Date(`${name}-01T00:00:00Z`).toLocaleDateString(words.locale, {
          month: 'short',
          year: 'numeric',
          timeZone: 'UTC'
        })
      : name
  const points = chart.points.map((point) => ({ name: named(point.name), value: point.value }))
  const shown = { ...chart, points: chart.points.map((point) => ({ ...point, name: named(point.name) })) }
  const title = words.title(chart.column, chart.by)
  const pick = (index: number) => setPicked(picked === index ? null : index)
  const point = picked === null ? undefined : shown.points[picked]
  return (
    <figure className="my-3" aria-label={title}>
      <ChartHead title={title} code={sheetChartCode(shown, title)} />
      {chart.kind === 'barre' ? (
        <ChartBars points={points} format={format} onPick={{ index: picked, pick }} />
      ) : (
        <>
          <Suspense fallback={<ChartBars points={points} format={format} />}>
            <LazyChartLive chart={{ kind: chart.kind, title, points }} format={format} />
          </Suspense>
          <div className="mt-2 flex flex-wrap gap-2">
            {points.map((item, index) => (
              <button
                key={`${item.name}-${index}`}
                type="button"
                aria-expanded={picked === index}
                onClick={() => pick(index)}
                className={`btn btn-outline ${picked === index ? 'bg-white/10' : ''}`}
              >
                {item.name}
              </button>
            ))}
          </div>
        </>
      )}
      <p className="mt-2 text-xs text-white/70">
        {words.from(chart.column, chart.file, chart.sheet, chart.counted)}
        {chart.skipped > 0 && ` ${words.skipped(chart.skipped)}`}
        {chart.left && ` ${words.left(chart.left)}`}
        {chart.cut && ` ${words.cut}`}
      </p>
      {point && <SheetChartRows point={point} total={format(point.value)} onClose={() => setPicked(null)} />}
    </figure>
  )
}

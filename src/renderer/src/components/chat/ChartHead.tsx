import { useState } from 'react'
import { Check, Copy, Library } from 'lucide-react'
import { chartAsCsv, parseChart } from '../../../../shared/chart'
import { useLanguage } from '../../language'
import { Hint } from '../common/Hint'
import { useKeep } from '../kept/useKeep'

/**
 * The line above a chart: its title, the button that keeps it and the one that copies its numbers.
 *
 * @param props.title the title of the chart, may be empty
 * @param props.code the chart as the JSON of a «grafico» block
 * @returns the caption of the figure
 */
export function ChartHead({ title, code }: { title: string; code: string }) {
  const { testi: all } = useLanguage()
  const labels = all.chat
  const words = all.kept
  const [copied, setCopied] = useState(false)
  const keeping = useKeep()
  const copy = () => {
    const chart = parseChart(code)
    if (!chart) return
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
    <figcaption className="mb-2 flex items-center justify-between gap-2 text-sm text-white/70">
      <span className="min-w-0 flex-1 truncate">{title}</span>
      {keeping.problem && <span className="text-xs text-red-300">{keeping.problem}</span>}
      {keeping.can && (
        <Hint text={keeping.kept ? words.doneChart : words.keepChart}>
          <button
            type="button"
            aria-label={keeping.kept ? words.doneChart : words.keepChart}
            disabled={keeping.closed}
            onClick={() => void keeping.keep({ kind: 'chart', name: title, chart: code })}
            className="inline-flex size-9 shrink-0 items-center justify-center rounded-md text-white/70 hover:bg-white/10 hover:text-white"
          >
            {keeping.kept ? <Check size={16} aria-hidden="true" /> : <Library size={16} aria-hidden="true" />}
          </button>
        </Hint>
      )}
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
  )
}

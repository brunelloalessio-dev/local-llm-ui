import { X } from 'lucide-react'
import type { SheetChartPoint } from '../../../../shared/sheetChart'
import { useLanguage } from '../../language'
import { Hint } from '../common/Hint'

/**
 * The rows of the sheet behind one value of a chart.
 *
 * @param props.point the value, with the rows kept
 * @param props.total the value, already written
 * @param props.onClose closes the list
 * @returns the card
 */
export function SheetChartRows({
  point,
  total,
  onClose
}: {
  point: SheetChartPoint
  total: string
  onClose: () => void
}) {
  const words = useLanguage().testi.sheetChart
  const more = point.rows - point.lines.length
  return (
    <section className="answer-card" aria-label={words.rows(point.name, point.rows, total)}>
      <div className="flex items-center gap-2">
        <p className="card-head min-w-0 flex-1">{words.rows(point.name, point.rows, total)}</p>
        <Hint text={words.close}>
          <button type="button" className="btn-icon" aria-label={words.close} onClick={onClose}>
            <X size={16} aria-hidden="true" />
          </button>
        </Hint>
      </div>
      <ul className="selezionabile mt-1 max-h-64 divide-y divide-white/10 overflow-y-auto text-code leading-6">
        {point.lines.map((line, index) => (
          <li key={index} className="break-words py-1">
            {line}
          </li>
        ))}
      </ul>
      {more > 0 && (
        <p className="mt-1 text-xs text-white/70">{point.lines.length ? words.more(more) : words.notKept}</p>
      )}
    </section>
  )
}

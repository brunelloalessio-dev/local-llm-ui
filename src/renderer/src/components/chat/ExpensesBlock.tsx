import { useState } from 'react'
import { Copy } from 'lucide-react'
import { centsText, expensesAsCsv, parseExpenses } from '../../../../shared/expenses'
import { useLanguage } from '../../language'
import { Hint } from '../common/Hint'
import { copyText } from './share'
import { ExpensesDownload } from './ExpensesDownload'

/**
 * A table of expenses the model collected from documents, written as data in a «spese» block. Fioca draws
 * the rows and adds the totals per category itself: the model never gives a sum. A small button copies the
 * table for a spreadsheet. Nothing is advice: it only lists what was found.
 *
 * @param props.code the JSON the model wrote
 * @returns the table with its totals
 */
export function ExpensesBlock({ code }: { code: string }) {
  const labels = useLanguage().testi.chat
  const [copied, setCopied] = useState(false)
  const table = parseExpenses(code)
  if (!table) return null
  const copy = () => {
    if (!copyText(expensesAsCsv(table))) return
    setCopied(true)
    window.setTimeout(() => setCopied(false), 1500)
  }
  return (
    <figure
      className="my-3 rounded-xl border border-white/10 bg-raised"
      aria-label={table.title || labels.expensesTitle}
    >
      <figcaption className="flex items-center justify-between gap-2 px-3 py-1.5 text-sm text-white/70">
        <span className="min-w-0 truncate">{table.title || labels.expensesTitle}</span>
        <span className="flex shrink-0 items-center">
          <Hint text={copied ? labels.copied : labels.expensesCopy}>
            <button
              type="button"
              aria-label={labels.expensesCopy}
              onClick={copy}
              className="inline-flex size-9 shrink-0 items-center justify-center rounded-md text-white/70 hover:bg-white/10 hover:text-white"
            >
              <Copy size={16} aria-hidden="true" />
            </button>
          </Hint>
          <ExpensesDownload table={table} />
        </span>
      </figcaption>
      <div className="max-h-80 overflow-auto">
        <table className="w-full text-sm [&_td]:border-0">
          <tbody>
            {table.rows.map((row, index) => (
              <tr key={`${row.what}-${index}`} className="border-t border-white/10">
                <td className="whitespace-nowrap px-3 py-1.5 text-white/70">{row.date}</td>
                <td className="px-3 py-1.5">{row.what}</td>
                <td className="px-3 py-1.5 text-white/70">{row.category}</td>
                <td className="whitespace-nowrap px-3 py-1.5 text-right tabular-nums">{centsText(row.cents)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="border-t border-white/10 px-3 py-2 text-sm">
        <p className="mb-1 text-white/70">{labels.expensesByCategory}</p>
        {table.totals.map((line) => (
          <p key={line.category} className="flex justify-between gap-3">
            <span className="min-w-0 break-words">{line.category}</span>
            <span className="tabular-nums">{centsText(line.cents)}</span>
          </p>
        ))}
        <p className="mt-1 flex justify-between gap-3 border-t border-white/10 pt-1 font-medium">
          <span>{labels.expensesTotal}</span>
          <span className="tabular-nums">{centsText(table.totalCents)}</span>
        </p>
        <p className="mt-2 text-xs text-white/70">
          {labels.expensesNote}
          {table.skipped > 0 && ` ${labels.expensesSkipped(table.skipped)}`}
        </p>
      </div>
    </figure>
  )
}

import { useContext } from 'react'
import { Download } from 'lucide-react'
import type { Expenses } from '../../../../shared/expenses'
import { centsText } from '../../../../shared/expenses'
import { expensesWorkbook } from '../../../../shared/office/expensesWorkbook'
import { tableCsv } from '../../../../shared/tableCopy'
import { OpenChatContext } from './conversation'
import { openSheet } from '../sheet/sheetStore'
import { useLanguage } from '../../language'
import { Hint } from '../common/Hint'
import { usePopover } from '../common/usePopover'

/** Saves some bytes as a file named by the browser's download. */
function save(bytes: BlobPart | Uint8Array<ArrayBuffer>, type: string, name: string): void {
  const link = document.createElement('a')
  link.href = URL.createObjectURL(new Blob([bytes], { type }))
  link.download = name
  link.click()
  URL.revokeObjectURL(link.href)
}

/**
 * The «download» button of the expenses table: a small menu with a CSV and an Excel workbook that has
 * one sheet per category.
 *
 * @param props.table the expenses as drawn
 * @returns the button and its menu
 */
export function ExpensesDownload({ table }: { table: Expenses }) {
  const { lingua, testi } = useLanguage()
  const labels = testi.chat
  const { open, setOpen, box } = usePopover()
  const chatId = useContext(OpenChatContext)?.conversation?.id
  // ! Text read from a document must not run as a formula once opened in a spreadsheet.
  const safe = (text: string) => (/^[=+\-@]/.test(text) ? `'${text}` : text)
  /** The table as a CSV file, with the separator of the language. */
  const csv = () => {
    const rows = table.rows.map((row) => [row.date, safe(row.what), safe(row.category), centsText(row.cents)])
    save(
      tableCsv([['Data', 'Voce', 'Categoria', 'Importo'], ...rows], lingua === 'it' ? ';' : ','),
      'text/csv',
      'spese.csv'
    )
  }
  /** The table as an Excel workbook. */
  const excel = () =>
    save(
      expensesWorkbook(table) as Uint8Array<ArrayBuffer>,
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'spese.xlsx'
    )
  /** The table as a sheet on the whole screen, to add formulas next to it. */
  const sheet = () =>
    openSheet(
      labels.expensesSheetName,
      [
        ['Data', 'Voce', 'Categoria', 'Importo'],
        ...table.rows.map((row) => [row.date, safe(row.what), safe(row.category), centsText(row.cents)])
      ],
      { chatId }
    )
  const items: [string, () => void][] = [
    [labels.expensesCsv, csv],
    [labels.expensesExcel, excel],
    [labels.expensesSheet, sheet]
  ]
  return (
    <div ref={box} className="relative">
      <Hint text={labels.expensesDownload}>
        <button
          type="button"
          aria-label={labels.expensesDownload}
          aria-haspopup="menu"
          aria-expanded={open}
          onClick={() => setOpen((value) => !value)}
          className="inline-flex size-9 shrink-0 items-center justify-center rounded-md text-white/70 hover:bg-white/10 hover:text-white"
        >
          <Download size={16} aria-hidden="true" />
        </button>
      </Hint>
      {open && (
        <div
          role="menu"
          className="absolute right-0 top-full z-30 mt-1 w-64 rounded-xl border border-white/10 bg-overlay p-1 shadow-xl"
        >
          {items.map(([text, run]) => (
            <button
              key={text}
              type="button"
              role="menuitem"
              onClick={() => {
                setOpen(false)
                run()
              }}
              className="block w-full rounded-lg px-2 py-2 text-left text-sm text-white hover:bg-white/10"
            >
              {text}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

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
import { DragHint } from '../common/DragHint'
import { saveFile } from '../common/saveFile'
import { usePopover } from '../common/usePopover'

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
  const XLSX = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
  /** The table as the text of a CSV file, with the separator of the language. */
  const csv = () => {
    const rows = table.rows.map((row) => [row.date, safe(row.what), safe(row.category), centsText(row.cents)])
    return tableCsv([['Data', 'Voce', 'Categoria', 'Importo'], ...rows], lingua === 'it' ? ';' : ',')
  }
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
  const items: { text: string; run: () => void; file?: [string, () => string | Uint8Array] }[] = [
    { text: labels.expensesCsv, run: () => saveFile(csv(), 'text/csv', 'spese.csv'), file: ['spese.csv', csv] },
    {
      text: labels.expensesExcel,
      run: () => saveFile(expensesWorkbook(table), XLSX, 'spese.xlsx'),
      file: ['spese.xlsx', () => expensesWorkbook(table)]
    },
    { text: labels.expensesSheet, run: sheet }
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
          {items.map(({ text, run, file }) => {
            const button = (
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
            )
            return file ? (
              <DragHint key={text} name={file[0]} content={file[1]}>
                {button}
              </DragHint>
            ) : (
              button
            )
          })}
        </div>
      )}
    </div>
  )
}

import { Search, X } from 'lucide-react'
import { useRef, useState, type ReactNode } from 'react'
import { TABLE_FILTER_ROWS_MIN } from '../../../../shared/limits'
import { tableClipboard, tableCsv } from '../../../../shared/tableCopy'
import { useLanguage } from '../../language'
import { Hint } from '../common/Hint'
import { copyText } from './share'
import { SortableTable } from './SortableTable'
import { tableParts } from './tableRows'
import { useTableView } from './useTableView'

/**
 * A table of an answer, framed like a block of code, with buttons that save it as CSV or copy it for a spreadsheet.
 * Once written, its headings sort it, and from `TABLE_FILTER_ROWS_MIN` rows a lens opens a filter.
 * Copy and download take the rows as shown.
 *
 * @param props.children the head and body of the table
 * @param props.streaming true while it is still being written: there is nothing whole to copy yet
 * @returns the framed table
 */
export function TableBlock({ children, streaming }: { children?: ReactNode; streaming?: boolean }) {
  const table = useRef<HTMLTableElement>(null)
  const [copied, setCopied] = useState(false)
  const { testi, lingua } = useLanguage()
  const labels = testi.chat
  const parts = tableParts(children)
  const view = useTableView(parts?.head ?? [], parts?.rows ?? [])
  const sortable = !streaming && parts !== null && parts.rows.length > 1
  const filterable = sortable && parts.rows.length >= TABLE_FILTER_ROWS_MIN

  /** The text of each cell, as the table shows it. */
  const cells = () =>
    [...(table.current?.rows ?? [])].map((row) => [...row.cells].map((cell) => cell.textContent || ''))

  /** Saves the table as a file a spreadsheet opens. */
  function download() {
    const csv = tableCsv(cells(), lingua === 'it' ? ';' : ',')
    const link = document.createElement('a')
    link.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }))
    link.download = `${labels.table.toLowerCase()}.csv`
    link.click()
    URL.revokeObjectURL(link.href)
  }

  /** Copies what the table shows and says so on the button for a moment. */
  function copy() {
    const { html, text } = tableClipboard(cells())
    if (!copyText(text, html)) return
    setCopied(true)
    window.setTimeout(() => setCopied(false), 1400)
  }

  return (
    <div className="table-frame my-3 overflow-hidden rounded-xl border border-white/10 bg-raised">
      <div className="not-prose flex items-center justify-between gap-2 px-3 py-1.5 text-xs text-white/70">
        {view.filtering ? (
          <span className="flex min-w-0 flex-1 items-center gap-2">
            <input
              autoFocus
              aria-label={labels.tableFilter}
              placeholder={labels.tableFilter}
              value={view.query}
              onChange={(event) => view.table.setGlobalFilter(event.target.value)}
              className="field min-w-0 flex-1"
            />
            <span className="shrink-0">{labels.tableRows(view.shown.length, view.total)}</span>
          </span>
        ) : (
          <span>{labels.table}</span>
        )}
        <span className={`flex shrink-0 gap-1 ${streaming ? 'invisible' : ''}`}>
          {filterable && (
            <Hint text={view.filtering ? labels.tableFilterClear : labels.tableFilter}>
              <button
                type="button"
                aria-label={view.filtering ? labels.tableFilterClear : labels.tableFilter}
                onClick={view.toggleFilter}
                className="text-white min-h-9 py-1 text-sm rounded-md px-2 hover:bg-white/10 hover:text-white"
              >
                {view.filtering ? <X size={14} aria-hidden="true" /> : <Search size={14} aria-hidden="true" />}
              </button>
            </Hint>
          )}
          <button
            type="button"
            onClick={download}
            className="text-white min-h-9 py-1 text-sm rounded-md px-2 hover:bg-white/10 hover:text-white"
          >
            {labels.csv}
          </button>
          <button
            type="button"
            onClick={copy}
            className="text-white min-h-9 py-1 text-sm rounded-md px-2 hover:bg-white/10 hover:text-white"
          >
            {copied ? labels.copied : labels.copy}
          </button>
        </span>
      </div>
      <div className="overflow-x-auto">
        {sortable ? <SortableTable view={view} tableRef={table} /> : <table ref={table}>{children}</table>}
      </div>
    </div>
  )
}

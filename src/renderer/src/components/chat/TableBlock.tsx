import { Search, X } from 'lucide-react'
import { useContext, useRef, useState, type ReactNode } from 'react'
import { TABLE_FILTER_ROWS_MIN } from '../../../../shared/limits'
import { tableClipboard, tableCsv } from '../../../../shared/tableCopy'
import { useLanguage } from '../../language'
import { Hint } from '../common/Hint'
import { DragHint } from '../common/DragHint'
import { saveFile } from '../common/saveFile'
import { KeepTable } from '../kept/KeepTable'
import { OpenChatContext } from './conversation'
import { copyText } from './share'
import { openSheet } from '../sheet/sheetStore'
import { SortableTable } from './SortableTable'
import { tableParts } from './tableRows'
import { TableFilterField } from './TableFilterField'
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
  const chatId = useContext(OpenChatContext)?.conversation?.id
  const view = useTableView(parts?.head ?? [], parts?.rows ?? [])
  const sortable = !streaming && parts !== null && parts.rows.length > 1
  const filterable = sortable && parts.rows.length >= TABLE_FILTER_ROWS_MIN

  /** The text of each cell, as the table shows it. */
  const cells = () =>
    [...(table.current?.rows ?? [])].map((row) => [...row.cells].map((cell) => cell.textContent || ''))

  const fileName = `${labels.table.toLowerCase()}.csv`
  const csv = () => tableCsv(cells(), lingua === 'it' ? ';' : ',')

  /** Saves the table as a file a spreadsheet opens. */
  function download() {
    saveFile(csv(), 'text/csv;charset=utf-8', fileName)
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
        {view.filtering ? <TableFilterField view={view} /> : <span>{labels.table}</span>}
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
          {sortable && (
            <button
              type="button"
              onClick={() => openSheet(labels.sheet.name, cells(), { chatId, generic: true })}
              className="text-white min-h-9 py-1 text-sm rounded-md px-2 hover:bg-white/10 hover:text-white"
            >
              {labels.sheet.open}
            </button>
          )}
          <DragHint name={fileName} content={csv}>
            <button
              type="button"
              onClick={download}
              className="text-white min-h-9 py-1 text-sm rounded-md px-2 hover:bg-white/10 hover:text-white"
            >
              {labels.csv}
            </button>
          </DragHint>
          <button
            type="button"
            onClick={copy}
            className="text-white min-h-9 py-1 text-sm rounded-md px-2 hover:bg-white/10 hover:text-white"
          >
            {copied ? labels.copied : labels.copy}
          </button>
          {parts && <KeepTable cells={cells} />}
        </span>
      </div>
      <div className="overflow-x-auto">
        {sortable ? <SortableTable view={view} tableRef={table} /> : <table ref={table}>{children}</table>}
      </div>
    </div>
  )
}

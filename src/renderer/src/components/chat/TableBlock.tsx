import { useRef, useState, type ReactNode } from 'react'
import { tableClipboard, tableCsv } from '../../../../shared/tableCopy'
import { useLanguage } from '../../language'
import { copyText } from './share'

/**
 * A table of an answer, framed like a block of code, with buttons that save it as CSV or copy it for a spreadsheet.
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
      <div className="not-prose flex items-center justify-between px-3 py-1.5 text-xs text-white/70">
        <span>{labels.table}</span>
        <span className={`flex gap-1 ${streaming ? 'invisible' : ''}`}>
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
        <table ref={table}>{children}</table>
      </div>
    </div>
  )
}

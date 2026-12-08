import { useRef, useState, type ReactNode } from 'react'
import { tableClipboard } from '../../../../shared/tableCopy'
import { useLanguage } from '../../language'
import { copyText } from './share'

/**
 * A table of an answer, framed like a block of code, with a button that copies it for a spreadsheet.
 *
 * @param props.children the head and body of the table
 * @param props.streaming true while it is still being written: there is nothing whole to copy yet
 * @returns the framed table
 */
export function TableBlock({ children, streaming }: { children?: ReactNode; streaming?: boolean }) {
  const table = useRef<HTMLTableElement>(null)
  const [copied, setCopied] = useState(false)
  const labels = useLanguage().testi.chat

  /** Copies what the table shows and says so on the button for a moment. */
  function copy() {
    const rows = [...(table.current?.rows ?? [])].map((row) => [...row.cells].map((cell) => cell.textContent || ''))
    const { html, text } = tableClipboard(rows)
    if (!copyText(text, html)) return
    setCopied(true)
    window.setTimeout(() => setCopied(false), 1400)
  }

  return (
    <div className="table-frame my-3 overflow-hidden rounded-xl border border-white/10 bg-[#101010]">
      <div className="not-prose flex items-center justify-between px-3 py-1.5 text-xs text-white/50">
        <span>{labels.table}</span>
        <button
          type="button"
          onClick={copy}
          className={`rounded-md px-2 py-1 hover:bg-white/10 hover:text-white ${streaming ? 'invisible' : ''}`}
        >
          {copied ? labels.copied : labels.copy}
        </button>
      </div>
      <div className="overflow-x-auto">
        <table ref={table}>{children}</table>
      </div>
    </div>
  )
}

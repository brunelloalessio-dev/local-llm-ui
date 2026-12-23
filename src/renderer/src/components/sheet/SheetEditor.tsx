import { Suspense, useState } from 'react'
import { Check, Undo2 } from 'lucide-react'
import { gridWorkbook } from '../../../../shared/office/gridWorkbook'
import { cellResult, shownCell } from '../../../../shared/sheetFormula'
import { marksLeft } from '../../../../shared/sheetMarks'
import { tableClipboard } from '../../../../shared/tableCopy'
import { useLanguage } from '../../language'
import { Hint } from '../common/Hint'
import { Modal } from '../common/Modal'
import { PrintButton } from '../common/PrintButton'
import { DragHint } from '../common/DragHint'
import { saveFile } from '../common/saveFile'
import { commandKeys } from '../common/shortcutKeys'
import { copyText } from '../chat/share'
import { LazySheetGrid } from './LazySheetGrid'
import type { OpenSheet } from './sheetStore'
import { useKeptSheet } from './useKeptSheet'
import { useSheetCells } from './useSheetCells'

/**
 * The sheet on the whole screen: its name with «Download .xlsx», «Copy» and «Close», the bar with the formula
 * of the chosen cell, and the grid. Changes live only here, until «Keep» puts it in the collection.
 *
 * ! The class sheet-panel tells the chat that a sheet is open, so its find shortcut stays off.
 *
 * @param props.sheet the sheet as opened
 * @param props.onClose closes it
 * @returns the screen
 */
export function SheetEditor({ sheet, onClose }: { sheet: OpenSheet; onClose: () => void }) {
  const { testi, lingua } = useLanguage()
  const words = testi.chat.sheet
  const cells = useSheetCells(sheet.grid, sheet.doubts)
  const { grid } = cells
  const [chosen, setChosen] = useState<{ row: number; column: number } | null>(null)
  const [copied, setCopied] = useState(false)
  const keeping = useKeptSheet(sheet, cells.now)
  const doubtful = Boolean(chosen && cells.marks?.[chosen.row]?.[chosen.column])
  const left = marksLeft(cells.marks)
  const raw = chosen ? (grid[chosen.row]?.[chosen.column] ?? '') : ''

  /** Writes one cell, from the formula bar. */
  const write = (value: string) => {
    if (!chosen) return
    cells.set(
      grid.map((row, index) =>
        index === chosen.row ? row.map((cell, c) => (c === chosen.column ? value : cell)) : row
      ),
      `${chosen.row}:${chosen.column}`
    )
  }

  const fileName = `${sheet.name.toLowerCase()}.xlsx`
  /** Saves the sheet as an Excel file, formulas included. */
  const download = () => {
    const type = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    saveFile(gridWorkbook(sheet.name, grid, cells.marks), type, fileName)
  }

  /** What the cells show, with the results of the formulas. */
  const shown = () => grid.map((row, r) => row.map((_, c) => shownCell(cellResult(grid, r, c), lingua, words)))

  /** Copies what the cells show, for a spreadsheet. */
  const copy = () => {
    const { html, text } = tableClipboard(shown())
    if (!copyText(text, html)) return
    setCopied(true)
    window.setTimeout(() => setCopied(false), 1400)
  }

  return (
    <Modal label={words.title} onClose={onClose}>
      <div className="sheet-panel app-no-drag fixed inset-0 z-50 flex flex-col bg-surface pt-[env(safe-area-inset-top)]">
        <div className="flex flex-wrap items-center gap-2 px-4 pb-2 pt-10 md:pt-4">
          {/* On a phone the name and «Close» take the first row, the other buttons the second. */}
          <h2 className="min-w-0 flex-1 truncate text-ui font-semibold max-md:-order-2 max-md:basis-[calc(100%-6rem)]">
            {sheet.name}
          </h2>
          <Hint text={words.undo} keys={commandKeys('Z')}>
            <button
              type="button"
              className="btn-icon"
              aria-label={words.undo}
              disabled={!cells.canUndo}
              onClick={cells.undo}
            >
              <Undo2 size={16} />
            </button>
          </Hint>
          {keeping.kept ? (
            <span className="flex items-center gap-1.5 text-sm" role="status">
              <Check size={14} aria-hidden="true" />
              <span className="sr-only">{testi.kept.sheetKept}</span>
              <span aria-hidden="true">{testi.kept.sheetDone}</span>
            </span>
          ) : (
            <button type="button" disabled={keeping.busy} onClick={() => void keeping.keep()} className="btn btn-solid">
              {testi.kept.keep}
            </button>
          )}
          <DragHint name={fileName} content={() => gridWorkbook(sheet.name, grid, cells.marks)}>
            <button type="button" onClick={download} className="btn btn-outline">
              {words.download}
            </button>
          </DragHint>
          <button type="button" onClick={copy} className="btn btn-ghost">
            {copied ? words.copied : words.copy}
          </button>
          <PrintButton page={() => ({ title: sheet.name, parts: [{ kind: 'table', rows: shown() }] })} />
          <button type="button" onClick={onClose} className="btn btn-ghost max-md:-order-1">
            {words.close}
          </button>
        </div>
        <div className="flex items-center gap-2 px-4 pb-2">
          <span className="text-sm italic text-white/70" aria-hidden="true">
            fx
          </span>
          <input
            aria-label={words.formula}
            value={raw}
            disabled={!chosen}
            onChange={(event) => write(event.target.value)}
            className={`field min-w-0 flex-1 font-mono ${doubtful ? 'border-accent text-accent' : ''}`}
          />
          {chosen && doubtful && (
            <button type="button" className="btn btn-outline" onClick={() => cells.settle(chosen.row, chosen.column)}>
              {testi.paper.table.right}
            </button>
          )}
        </div>
        <div className="min-h-0 flex-1 px-4">
          <Suspense fallback={null}>
            <LazySheetGrid cells={cells} onChoose={setChosen} />
          </Suspense>
        </div>
        <p className="px-4 py-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] text-xs text-white/70">
          {keeping.problem && <span className="text-red-300">{keeping.problem} </span>}
          {left > 0 && <span className="text-amber-100/80">{testi.paper.table.doubts(left)}. </span>}
          {sheet.rows !== undefined && <span className="text-amber-100/80">{words.cut(sheet.rows)} </span>}
          {sheet.file && `${words.fromFile} `}
          {keeping.kept ? testi.kept.sheetKept : words.note}
        </p>
      </div>
    </Modal>
  )
}

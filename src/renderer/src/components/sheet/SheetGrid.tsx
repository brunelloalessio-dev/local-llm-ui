import { DataGrid, renderTextEditor, type Column } from 'react-data-grid'
import 'react-data-grid/lib/styles.css'
import { cellResult, shownCell } from '../../../../shared/sheetFormula'
import { useLanguage } from '../../language'
import { LineMenu } from './LineMenu'
import type { SheetCells } from './useSheetCells'

/** A row of the grid: its place, and one key per column holding what is written in the cell. */
type GridRow = { index: number } & Record<string, string | number>

/**
 * The grid of the sheet: row numbers, columns A, B, C…, each cell showing its text, the number its
 * formula gives, or the error. Double click or typing edits what is written; Enter keeps it.
 *
 * @param props.cells the cells as written, and what changes them
 * @param props.onChoose takes the cell chosen, for the formula bar
 * @returns the grid
 */
export function SheetGrid({
  cells,
  onChoose
}: {
  cells: SheetCells
  onChoose: (cell: { row: number; column: number } | null) => void
}) {
  const { testi, lingua } = useLanguage()
  const words = testi.chat.sheet
  const { grid, marks } = cells
  const width = grid[0]?.length ?? 0
  const rows: GridRow[] = grid.map((row, index) => ({
    index,
    ...Object.fromEntries(row.map((cell, column) => [`c${column}`, cell]))
  }))
  const columns: Column<GridRow>[] = [
    {
      key: 'index',
      name: '',
      frozen: true,
      width: 44,
      renderCell: ({ row }) => <LineMenu line="row" at={row.index} cells={cells} />
    },
    ...Array.from({ length: width }, (_, column) => ({
      key: `c${column}`,
      name: '',
      renderHeaderCell: () => <LineMenu line="column" at={column} cells={cells} />,
      editable: true,
      resizable: true,
      width: 136,
      minWidth: 72,
      renderEditCell: renderTextEditor,
      cellClass: ({ index }: GridRow) => (marks?.[index]?.[column] ? 'sheet-doubt' : undefined),
      renderCell: ({ row }: { row: GridRow }) => {
        const result = cellResult(grid, row.index, column)
        const shown = shownCell(result, lingua, words)
        return 'error' in result ? <span className="text-red-300">{shown}</span> : shown
      }
    }))
  ]
  return (
    // Escape in a cell being written undoes the cell, not the whole sheet.
    <div data-escape-keeps className="h-full">
      <DataGrid
        className="sheet-grid h-full"
        columns={columns}
        rows={rows}
        onRowsChange={(changed) =>
          cells.set(changed.map((row) => Array.from({ length: width }, (_, column) => String(row[`c${column}`] ?? ''))))
        }
        onActivePositionChange={({ rowIdx, column }) =>
          onChoose(rowIdx >= 0 && column && column.idx > 0 ? { row: rowIdx, column: column.idx - 1 } : null)
        }
      />
    </div>
  )
}

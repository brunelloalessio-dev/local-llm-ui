import { DataGrid, renderTextEditor, type Column } from 'react-data-grid'
import 'react-data-grid/lib/styles.css'
import { letter } from '../../../../shared/office/workbook'
import { cellResult } from '../../../../shared/sheetFormula'
import { useLanguage } from '../../language'

/** A row of the grid: its place, and one key per column holding what is written in the cell. */
type GridRow = { index: number } & Record<string, string | number>

/**
 * The grid of the sheet: row numbers, columns A, B, C…, each cell showing its text, the number its
 * formula gives, or the error. Double click or typing edits what is written; Enter keeps it.
 *
 * @param props.grid the cells as written
 * @param props.onGrid takes the cells after an edit
 * @param props.onChoose takes the cell chosen, for the formula bar
 * @returns the grid
 */
export function SheetGrid({
  grid,
  onGrid,
  onChoose
}: {
  grid: string[][]
  onGrid: (grid: string[][]) => void
  onChoose: (cell: { row: number; column: number } | null) => void
}) {
  const { testi, lingua } = useLanguage()
  const errors = testi.chat.sheet.errors
  const width = grid[0]?.length ?? 0
  const rows: GridRow[] = grid.map((cells, index) => ({
    index,
    ...Object.fromEntries(cells.map((cell, column) => [`c${column}`, cell]))
  }))
  const columns: Column<GridRow>[] = [
    { key: 'index', name: '', frozen: true, width: 44, renderCell: ({ row }) => row.index + 1 },
    ...Array.from({ length: width }, (_, column) => ({
      key: `c${column}`,
      name: letter(column),
      editable: true,
      resizable: true,
      width: 136,
      minWidth: 72,
      renderEditCell: renderTextEditor,
      renderCell: ({ row }: { row: GridRow }) => {
        const result = cellResult(grid, row.index, column)
        if ('number' in result) return result.number.toLocaleString(lingua, { maximumFractionDigits: 10 })
        if ('error' in result) return <span className="text-red-300">{errors[result.error]}</span>
        return result.text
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
          onGrid(changed.map((row) => Array.from({ length: width }, (_, column) => String(row[`c${column}`] ?? ''))))
        }
        onActivePositionChange={({ rowIdx, column }) =>
          onChoose(rowIdx >= 0 && column && column.idx > 0 ? { row: rowIdx, column: column.idx - 1 } : null)
        }
      />
    </div>
  )
}

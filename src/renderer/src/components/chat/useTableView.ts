import {
  columnFilteringFeature,
  createFilteredRowModel,
  createSortedRowModel,
  globalFilteringFeature,
  rowSortingFeature,
  tableFeatures,
  useTable
} from '@tanstack/react-table'
import { useState } from 'react'
import { compareCells, rowMatches } from '../../../../shared/tableSort'
import type { TableCell, TableRow } from './tableRows'

const features = tableFeatures({
  rowSortingFeature,
  columnFilteringFeature,
  globalFilteringFeature,
  sortedRowModel: createSortedRowModel(),
  filteredRowModel: createFilteredRowModel()
})

/**
 * The state of a table in an answer: which column it is sorted by and what the filter keeps.
 * A tap on a heading goes ascending, descending, then back to the order the model wrote.
 *
 * @param head - the heading cells
 * @param rows - the body rows
 * @returns the table of TanStack, the filter, whether the filter field is open, and the rows shown
 */
export function useTableView(head: TableCell[], rows: TableRow[]) {
  const [open, setOpen] = useState(false)
  const table = useTable({
    features,
    data: rows,
    columns: head.map((cell, column) => ({
      id: String(column),
      header: cell.text,
      // An empty cell is «undefined», so it stays last in both directions.
      accessorFn: (row: TableRow) => row.cells[column]?.text || undefined,
      sortUndefined: 'last' as const,
      sortDescFirst: false,
      sortFn: (a: { getValue: (id: string) => unknown }, b: { getValue: (id: string) => unknown }, id: string) =>
        compareCells(String(a.getValue(id)), String(b.getValue(id)))
    })),
    globalFilterFn: (row: { original: TableRow }, _id: string, query: unknown) =>
      rowMatches(
        row.original.cells.map((cell) => cell.text),
        String(query ?? '')
      ),
    getColumnCanGlobalFilter: () => true
  })
  const shown = table.getRowModel().rows.map((row) => row.original)
  return {
    table,
    shown,
    /** What is typed in the filter. */
    query: String(table.state.globalFilter ?? ''),
    head,
    total: rows.length,
    filtering: open,
    /** Opens the filter field, or closes it and shows every row again. */
    toggleFilter: () => {
      if (open) table.setGlobalFilter('')
      setOpen(!open)
    }
  }
}

/** What `useTableView` returns. */
export type TableView = ReturnType<typeof useTableView>

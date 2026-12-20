import { ArrowDown, ArrowUp, ArrowUpDown } from 'lucide-react'
import type { RefObject } from 'react'
import type { TableView } from './useTableView'

/**
 * A table of an answer whose headings sort it: a tap goes ascending, descending, then back to the order
 * the model wrote. The arrow shows on the sorted column, and on the others on hover (always, small, on a phone).
 *
 * @param props.view the state of the table, from `useTableView`
 * @param props.tableRef the table element, which copy and download read
 * @returns the table
 */
export function SortableTable({ view, tableRef }: { view: TableView; tableRef: RefObject<HTMLTableElement | null> }) {
  const headers = view.table.getHeaderGroups()[0]?.headers ?? []
  return (
    <table ref={tableRef}>
      <thead>
        <tr>
          {headers.map((header, column) => {
            const sorted = header.column.getIsSorted()
            const Arrow = sorted === 'asc' ? ArrowUp : sorted === 'desc' ? ArrowDown : ArrowUpDown
            return (
              <th
                key={header.id}
                aria-sort={sorted === 'asc' ? 'ascending' : sorted === 'desc' ? 'descending' : undefined}
                style={view.head[column]?.style}
              >
                <button type="button" onClick={header.column.getToggleSortingHandler()} className="table-sort">
                  {view.head[column]?.content}
                  <Arrow size={12} aria-hidden="true" className={sorted ? '' : 'table-sort-idle'} />
                </button>
              </th>
            )
          })}
        </tr>
      </thead>
      <tbody>
        {view.shown.map((row) => (
          <tr key={row.index}>
            {row.cells.map((cell, column) => (
              <td key={column} style={cell.style}>
                {cell.content}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  )
}

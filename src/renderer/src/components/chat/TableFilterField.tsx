import { useLanguage } from '../../language'
import type { TableView } from './useTableView'

/**
 * The filter of a table in an answer, in place of its name: the field and how many rows it keeps.
 *
 * @param props.view the state of the table, from `useTableView`
 * @returns the field and the count
 */
export function TableFilterField({ view }: { view: TableView }) {
  const labels = useLanguage().testi.chat
  return (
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
  )
}

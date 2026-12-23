import { Table2 } from 'lucide-react'
import { TABLE_VIEW_ROWS } from '../../../../shared/limits'
import { tableGrid, type PhotoTable } from '../../../../shared/photoTable'
import { useLanguage } from '../../language'
import { GridActions } from './GridActions'

/**
 * A table photographed (proposal A of 23/12/2026): its first rows with the cells to check in amber, and the button that
 * opens it as a sheet, where they stay in amber until they are written again.
 *
 * @param props.table what was read
 * @returns the card
 */
export function PhotoTableCard({ table }: { table: PhotoTable }) {
  const words = useLanguage().testi.paper.table
  const { title, rows, doubts, missing } = table
  // Past the first rows, only those with a cell to check.
  const inDoubt = new Set(doubts.map(([row, column]) => `${row}:${column}`))
  const shown = rows.map((_, row) => row).filter((row) => row > 0)
  const first = shown.filter((row, index) => index < TABLE_VIEW_ROWS || doubts.some(([at]) => at === row))
  const view = first.slice(0, TABLE_VIEW_ROWS * 2)
  /** One cell, said to be checked also to who cannot see its colour. */
  const cell = (row: number, column: number, Tag: 'td' | 'th') => {
    const doubtful = inDoubt.has(`${row}:${column}`)
    return (
      <Tag
        key={column}
        aria-label={doubtful ? words.check(rows[row][column]) : undefined}
        className={`border border-white/10 px-2 py-1 text-left font-normal ${doubtful ? 'bg-accent/20 text-accent' : ''}`}
      >
        {rows[row][column]}
      </Tag>
    )
  }
  const columns = rows[0].map((_, column) => column)
  return (
    <section className="answer-card" aria-label={title || words.title}>
      <p className="card-head">
        <Table2 size={14} className="shrink-0" aria-hidden="true" />
        <span className="min-w-0 truncate">{title || words.title}</span>
        <span className="ml-auto shrink-0">{words.size(rows.length, rows[0].length)}</span>
      </p>
      <div className="mt-3 overflow-x-auto">
        <table className="w-full border-collapse text-code tabular-nums">
          <thead className="text-white/70">
            <tr>{columns.map((column) => cell(0, column, 'th'))}</tr>
          </thead>
          <tbody>
            {view.map((row) => (
              <tr key={row}>{columns.map((column) => cell(row, column, 'td'))}</tr>
            ))}
          </tbody>
        </table>
      </div>
      {shown.length > view.length && (
        <p className="mt-1 text-xs text-white/70">{words.more(shown.length - view.length)}</p>
      )}
      <p className={`mt-2 text-xs ${doubts.length || missing ? 'text-amber-100/80' : 'text-white/70'}`}>
        {[doubts.length ? `${words.doubts(doubts.length)}.` : words.sure, missing && words.missing]
          .filter(Boolean)
          .join(' ')}
      </p>
      <GridActions name={title || words.title} cells={() => tableGrid(table)} doubts={doubts} />
    </section>
  )
}

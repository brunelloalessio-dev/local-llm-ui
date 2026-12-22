import { useContext, type LiHTMLAttributes } from 'react'
import { MovingRow } from './MovingRow'
import { GripContext, SortableContext } from './sortable'

/**
 * A row that can be put in order when it is inside a `SortableList`, and a plain list item everywhere else.
 *
 * @param props.rowId the id of the row in the list; the other props go on the list item
 * @returns the list item
 */
export function SortableRow({ rowId, ...item }: LiHTMLAttributes<HTMLLIElement> & { rowId: string }) {
  if (useContext(SortableContext)) return <MovingRow rowId={rowId} {...item} />
  // Inside a row that moves (a chat in a project folder) the grip is of that row, not of this one.
  return (
    <GripContext.Provider value={null}>
      <li {...item} />
    </GripContext.Provider>
  )
}

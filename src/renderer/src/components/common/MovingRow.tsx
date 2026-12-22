import type { LiHTMLAttributes } from 'react'
import { useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { GripContext, SortableContext } from './sortable'

/**
 * A row of a `SortableList`: it follows the pointer while it is dragged, and the others make room. Use it through
 * `SortableRow`.
 *
 * @param props.rowId the id of the row in the list; the other props go on the list item
 * @returns the list item, which gives its `Grip` the handles
 */
export function MovingRow({ rowId, ...item }: LiHTMLAttributes<HTMLLIElement> & { rowId: string }) {
  const { attributes, listeners, setActivatorNodeRef, setNodeRef, transform, transition, isDragging } = useSortable({
    id: rowId
  })
  return (
    <GripContext.Provider value={{ attributes, listeners, setActivatorNodeRef }}>
      <li
        {...item}
        ref={setNodeRef}
        className={`${item.className ?? ''} ${isDragging ? 'relative z-20 rounded-lg bg-overlay shadow-xl' : ''}`}
        style={{ transform: CSS.Translate.toString(transform), transition }}
      >
        {/* What is inside the row does not move by itself. */}
        <SortableContext.Provider value={false}>{item.children}</SortableContext.Provider>
      </li>
    </GripContext.Provider>
  )
}

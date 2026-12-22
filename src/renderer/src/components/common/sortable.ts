// What a list one can put in order by hand tells its rows, and a row its grip.
import { createContext } from 'react'
import type { useSortable } from '@dnd-kit/sortable'

/** Whether the rows around are inside a `SortableList`. */
export const SortableContext = createContext(false)

/** What a row hands to its grip: where the drag starts, for the mouse, a finger and the keyboard. */
export type GripHandles = Pick<ReturnType<typeof useSortable>, 'attributes' | 'listeners' | 'setActivatorNodeRef'>

/** The handles of the row around; null for a row that cannot be moved. */
export const GripContext = createContext<GripHandles | null>(null)

import { useState, type ReactNode } from 'react'
import {
  closestCenter,
  DndContext,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent
} from '@dnd-kit/core'
import {
  arrayMove,
  rectSortingStrategy,
  SortableContext as Places,
  sortableKeyboardCoordinates
} from '@dnd-kit/sortable'
import { useLanguage } from '../../language'
import { SortableContext } from './sortable'

/**
 * Lets its rows (`SortableRow`, each with a `Grip`) be put in order by dragging the grip, with the mouse or a finger,
 * or from the keyboard: Space takes the row, the arrows move it, Space again leaves it, Escape puts it back.
 *
 * @param props.ids the ids of the rows, in the order now
 * @param props.onOrder called with the ids in the new order; the row stays where it was left until it is done
 * @param props.children receives the ids in the order to draw them
 * @returns the rows; a row alone has nowhere to go and shows no grip
 */
export function SortableList({
  ids,
  onOrder,
  children
}: {
  ids: string[]
  onOrder: (ids: string[]) => Promise<unknown>
  children: (ids: string[]) => ReactNode
}) {
  const words = useLanguage().testi.reorder
  // The order just left by hand, shown until the computer has saved it.
  const [left, setLeft] = useState<string[] | null>(null)
  const shown = left ?? ids
  const sensors = useSensors(
    // A few pixels first: a simple press on the grip moves nothing.
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  )
  /** The place of a row, counted from 1. */
  const place = (id: string | number) => shown.indexOf(String(id)) + 1

  /** Leaves the row in its new place and saves the order. */
  async function drop({ active, over }: DragEndEvent) {
    if (!over || active.id === over.id) return
    const next = arrayMove(shown, place(active.id) - 1, place(over.id) - 1)
    setLeft(next)
    try {
      await onOrder(next)
    } finally {
      setLeft(null)
    }
  }

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCenter}
      onDragEnd={(event) => void drop(event)}
      accessibility={{
        screenReaderInstructions: { draggable: words.instructions },
        announcements: {
          onDragStart: ({ active }) => words.taken(place(active.id), shown.length),
          // It comes at once after the start too, over the row itself: that must not cover «taken».
          onDragOver: ({ active, over }) =>
            over ? words[over.id === active.id ? 'taken' : 'over'](place(over.id), shown.length) : undefined,
          onDragEnd: ({ over }) => (over ? words.left(place(over.id), shown.length) : words.back),
          onDragCancel: () => words.back
        }
      }}
    >
      <Places items={shown} strategy={rectSortingStrategy}>
        <SortableContext.Provider value={shown.length > 1}>{children(shown)}</SortableContext.Provider>
      </Places>
    </DndContext>
  )
}

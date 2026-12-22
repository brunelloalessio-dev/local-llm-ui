import { useContext } from 'react'
import { GripVertical } from 'lucide-react'
import { useLanguage } from '../../language'
import { Hint } from './Hint'
import { GripContext } from './sortable'

/**
 * The grip on the left of a row that can be moved: with a mouse it shows when the pointer is on the row, and takes no
 * room of its own; on a phone or a tablet it is always there. In a row that cannot be moved it is nothing.
 * ! The row needs the class `group`.
 *
 * @param props.name what the row is, for the tooltip and the screen reader
 * @returns the grip
 */
export function Grip({ name }: { name: string }) {
  const words = useLanguage().testi.reorder
  const handles = useContext(GripContext)
  if (!handles) return null
  return (
    <Hint text={words.move(name)}>
      <button
        type="button"
        ref={handles.setActivatorNodeRef}
        {...handles.attributes}
        {...handles.listeners}
        aria-label={words.move(name)}
        // ! The rows of the chats can also be dragged into a project, by the browser itself: from the grip that
        // ! must not start, or it would take the pointer away.
        draggable
        onDragStart={(event) => {
          event.preventDefault()
          event.stopPropagation()
        }}
        className="relative z-10 -ml-1 -mr-2 grid w-3 shrink-0 cursor-grab touch-none place-items-center self-stretch text-white opacity-0 focus-visible:opacity-100 active:cursor-grabbing group-hover:opacity-100 max-md:mx-0 max-md:w-9 max-md:opacity-100 [@media(hover:none)]:mx-0 [@media(hover:none)]:w-9 [@media(hover:none)]:opacity-100"
      >
        <GripVertical size={14} aria-hidden="true" />
      </button>
    </Hint>
  )
}

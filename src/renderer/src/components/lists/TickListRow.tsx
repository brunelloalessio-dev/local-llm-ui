import type { TickItem } from '../../../../shared/tickList'
import { Grip } from '../common/Grip'
import { SortableRow } from '../common/SortableRow'
import { useTickLists } from './tickListsState'

/**
 * One thing of a list, with its tick; one still to do has a grip to move it. Tall enough for a thumb on the phone.
 *
 * @param props.listId the list it is on
 * @param props.item the thing
 * @returns the row
 */
export function TickListRow({ listId, item }: { listId: string; item: TickItem }) {
  const { run } = useTickLists()
  return (
    <SortableRow rowId={item.id} className="group flex items-center gap-2">
      <Grip name={item.text} />
      <label className="flex min-h-9 min-w-0 flex-1 items-center gap-3 py-1 text-sm max-md:min-h-11 max-md:text-base">
        <input
          type="checkbox"
          className="size-4 shrink-0 max-md:size-5"
          checked={item.done}
          onChange={(event) => void run(() => window.lume.spuntaLista(listId, item.id, event.target.checked))}
        />
        <span className={`min-w-0 flex-1 break-words ${item.done ? 'text-white/70 line-through' : ''}`}>
          {item.text}
        </span>
      </label>
    </SortableRow>
  )
}

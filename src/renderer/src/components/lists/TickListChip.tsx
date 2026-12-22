import type { TickList } from '../../../../shared/tickList'
import { useLanguage } from '../../language'
import { Grip } from '../common/Grip'
import { SortableRow } from '../common/SortableRow'

/**
 * The chip of a list, with how many things are still to do, and a grip to move it among the others.
 *
 * @param props.list the list
 * @param props.shown whether it is the one on screen
 * @param props.onChoose shows it, by name
 * @returns the chip
 */
export function TickListChip({
  list,
  shown,
  onChoose
}: {
  list: TickList
  shown: boolean
  onChoose: (name: string) => void
}) {
  const words = useLanguage().testi.lists
  return (
    <SortableRow rowId={list.id} role="presentation" className="group flex items-center gap-2">
      <Grip name={list.name} />
      <button
        type="button"
        role="tab"
        aria-selected={shown}
        onClick={() => onChoose(list.name)}
        className={`btn btn-outline gap-1.5 ${shown ? 'bg-white/10' : ''}`}
      >
        {list.name}
        <span className="text-xs text-white/70">{words.count(list.items.filter((one) => !one.done).length)}</span>
      </button>
    </SortableRow>
  )
}

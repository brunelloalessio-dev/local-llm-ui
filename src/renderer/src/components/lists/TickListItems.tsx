import type { TickList } from '../../../../shared/tickList'
import { useLanguage } from '../../language'
import { SortableList } from '../common/SortableList'
import { TickListRow } from './TickListRow'
import { useTickLists } from './tickListsState'

/**
 * The things of one list: those still to do first, in the order put by hand, the ticked ones at the bottom, crossed,
 * then «Remove the ticked ones».
 *
 * @param props.list the list shown
 * @returns the rows
 */
export function TickListItems({ list }: { list: TickList }) {
  const words = useLanguage().testi.lists
  const { run } = useTickLists()
  const open = list.items.filter((item) => !item.done)
  const ticked = list.items.filter((item) => item.done)
  return (
    <>
      <ul className="divide-y divide-white/5">
        <SortableList
          ids={open.map((item) => item.id)}
          onOrder={(ids) => run(() => window.lume.riordina('items', ids.join(','), list.id))}
        >
          {(ids) =>
            ids.map((id) => {
              const item = open.find((one) => one.id === id)
              return item && <TickListRow key={id} listId={list.id} item={item} />
            })
          }
        </SortableList>
        {ticked.map((item) => (
          <TickListRow key={item.id} listId={list.id} item={item} />
        ))}
      </ul>
      {ticked.length > 0 && (
        <button
          type="button"
          className="btn btn-ghost"
          onClick={() => void run(() => window.lume.togliFatteLista(list.id))}
        >
          {words.clear}
        </button>
      )}
    </>
  )
}

import type { TickList } from '../../../../shared/tickList'
import { useLanguage } from '../../language'
import { PrintButton } from '../common/PrintButton'
import { SortableList } from '../common/SortableList'
import { TickListRow } from './TickListRow'
import { useTickLists } from './tickListsState'

/**
 * The things of one list: those still to do first, in the order put by hand, the ticked ones at the bottom, crossed,
 * then «Put everything back to do» for a list used again, «Remove the ticked ones» and «Print».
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
      <div className="flex flex-wrap gap-2">
        {ticked.length > 0 && (
          <>
            <button
              type="button"
              className="btn btn-outline"
              onClick={() => void run(() => window.lume.rimettiLista(list.id))}
            >
              {words.restart}
            </button>
            <button
              type="button"
              className="btn btn-ghost"
              onClick={() => void run(() => window.lume.togliFatteLista(list.id))}
            >
              {words.clear}
            </button>
          </>
        )}
        {open.length > 0 && (
          <PrintButton
            page={() => ({ title: list.name, parts: [{ kind: 'checks', items: open.map(({ text }) => text) }] })}
          />
        )}
      </div>
    </>
  )
}

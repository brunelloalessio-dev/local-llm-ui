import { Plus } from 'lucide-react'
import { useLanguage } from '../../language'
import { SortableList } from '../common/SortableList'
import { TickListChip } from './TickListChip'
import { useTickLists } from './tickListsState'

/**
 * The chips on top of the lists: one per list, with how many things are still to do, and «New list».
 *
 * @param props.shown the id of the list shown, or null while a new one is named
 * @param props.onChoose shows a list, by name, or '' to name a new one
 * @returns the row of chips
 */
export function TickListChips({ shown, onChoose }: { shown: string | null; onChoose: (name: string) => void }) {
  const words = useLanguage().testi.lists
  const { lists, run } = useTickLists()
  return (
    <ul className="flex flex-wrap gap-2" role="tablist" aria-label={words.title}>
      <SortableList
        ids={lists.map((item) => item.id)}
        onOrder={(ids) => run(() => window.lume.riordina('lists', ids.join(',')))}
      >
        {(ids) =>
          ids.map((id) => {
            const list = lists.find((item) => item.id === id)
            return list && <TickListChip key={id} list={list} shown={id === shown} onChoose={onChoose} />
          })
        }
      </SortableList>
      <li role="presentation">
        <button
          type="button"
          role="tab"
          aria-selected={shown === null}
          onClick={() => onChoose('')}
          className={`btn btn-ghost gap-1.5 ${shown === null ? 'bg-white/10' : ''}`}
        >
          <Plus size={15} aria-hidden="true" />
          {words.newList}
        </button>
      </li>
    </ul>
  )
}

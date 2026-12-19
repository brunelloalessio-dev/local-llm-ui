import { Plus } from 'lucide-react'
import { useLanguage } from '../../language'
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
  const { lists } = useTickLists()
  return (
    <div className="flex flex-wrap gap-2" role="tablist" aria-label={words.title}>
      {lists.map((item) => (
        <button
          key={item.id}
          type="button"
          role="tab"
          aria-selected={item.id === shown}
          onClick={() => onChoose(item.name)}
          className={`btn btn-outline gap-1.5 ${item.id === shown ? 'bg-white/10' : ''}`}
        >
          {item.name}
          <span className="text-xs text-white/70">{words.count(item.items.filter((one) => !one.done).length)}</span>
        </button>
      ))}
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
    </div>
  )
}

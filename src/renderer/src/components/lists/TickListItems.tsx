import type { TickList } from '../../../../shared/tickList'
import { useLanguage } from '../../language'
import { useTickLists } from './tickListsState'

/**
 * The things of one list: those still to do first, the ticked ones at the bottom, crossed, then
 * «Remove the ticked ones». Rows are tall enough for a thumb on the phone.
 *
 * @param props.list the list shown
 * @returns the rows
 */
export function TickListItems({ list }: { list: TickList }) {
  const words = useLanguage().testi.lists
  const { run } = useTickLists()
  const items = [...list.items.filter((item) => !item.done), ...list.items.filter((item) => item.done)]
  return (
    <>
      <ul className="divide-y divide-white/5">
        {items.map((item) => (
          <li key={item.id}>
            <label className="flex min-h-9 items-center gap-3 py-1 text-sm max-md:min-h-11 max-md:text-base">
              <input
                type="checkbox"
                className="size-4 shrink-0 max-md:size-5"
                checked={item.done}
                onChange={(event) => void run(() => window.lume.spuntaLista(list.id, item.id, event.target.checked))}
              />
              <span className={`min-w-0 flex-1 break-words ${item.done ? 'text-white/70 line-through' : ''}`}>
                {item.text}
              </span>
            </label>
          </li>
        ))}
      </ul>
      {list.items.some((item) => item.done) && (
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

import { useState } from 'react'
import { TICK_ITEM_MAX, TICK_LIST_NAME_MAX } from '../../../../shared/limits'
import { useLanguage } from '../../language'
import { Sheet } from '../common/Sheet'
import { useTickLists } from './tickListsState'

/**
 * The lists to tick: each with its things, ticked with a tap from any device; «Remove the ticked ones»
 * clears a list; a field adds a thing by hand to a list, made if it is new.
 * ? A plain placeholder: the look waits for the proposals of the graphic rules.
 *
 * @returns the sheet
 */
export function ListsSheet() {
  const words = useLanguage().testi.lists
  const { lists, run } = useTickLists()
  const [name, setName] = useState(() => lists[0]?.name ?? words.defaultName)
  const [text, setText] = useState('')
  const [problem, setProblem] = useState('')

  /** Adds what was written to the list named in the field. */
  async function add() {
    if (!text.trim()) return
    const failed = await run(() => window.lume.aggiungiLista(name.trim() || words.defaultName, text))
    setProblem(failed || '')
    if (!failed) setText('')
  }

  return (
    <Sheet title={words.title} subtitle={words.subtitle}>
      <div className="space-y-5">
        {!lists.length && <p className="text-sm text-white/70">{words.none}</p>}
        {lists.map((list) => (
          <section key={list.id}>
            <h3 className="mb-1 text-sm font-semibold">{list.name}</h3>
            <ul>
              {list.items.map((item) => (
                <li key={item.id}>
                  <label className="flex min-h-9 items-center gap-3 text-sm">
                    <input
                      type="checkbox"
                      className="size-4 shrink-0"
                      checked={item.done}
                      onChange={(event) =>
                        void run(() => window.lume.spuntaLista(list.id, item.id, event.target.checked))
                      }
                    />
                    <span className={`min-w-0 flex-1 break-words ${item.done ? 'line-through' : ''}`}>{item.text}</span>
                  </label>
                </li>
              ))}
            </ul>
            {list.items.some((item) => item.done) && (
              <button
                type="button"
                className="btn btn-ghost mt-1"
                onClick={() => void run(() => window.lume.togliFatteLista(list.id))}
              >
                {words.clear}
              </button>
            )}
          </section>
        ))}
        <form
          className="flex flex-wrap gap-2"
          onSubmit={(event) => {
            event.preventDefault()
            void add()
          }}
        >
          <input
            className="field w-32"
            aria-label={words.listName}
            maxLength={TICK_LIST_NAME_MAX}
            value={name}
            onChange={(event) => setName(event.target.value)}
          />
          <input
            className="field min-w-0 flex-1"
            aria-label={words.newItem}
            placeholder={words.newItem}
            maxLength={TICK_ITEM_MAX}
            value={text}
            onChange={(event) => setText(event.target.value)}
          />
          <button type="submit" className="btn btn-outline">
            {words.add}
          </button>
        </form>
        {problem && <p className="text-xs text-red-300">{problem}</p>}
      </div>
    </Sheet>
  )
}

import { useRef, useState } from 'react'
import { TICK_ITEM_MAX, TICK_LIST_NAME_MAX } from '../../../../shared/limits'
import { useLanguage } from '../../language'
import { EmptyState } from '../common/EmptyState'
import { Sheet } from '../common/Sheet'
import { TickListChips } from './TickListChips'
import { wantedList } from './listsSheetStore'
import { TickListItems } from './TickListItems'
import { useTickLists } from './tickListsState'

/**
 * The lists to tick, one at a time (proposal B of 17/12/2026): chips on top choose the list, with how many
 * things are still to do; the field to add is on top; ticked things go to the bottom, crossed, and
 * «Remove the ticked ones» clears them. Rows are tall enough for a thumb. Ticking works from any device.
 *
 * @returns the sheet
 */
export function ListsSheet() {
  const words = useLanguage().testi.lists
  const { lists, run } = useTickLists()
  // The list shown, by name (a new one is found by it once saved), or '' while naming a new one.
  const [chosen, setChosen] = useState(wantedList() || (lists[0]?.name ?? ''))
  const [name, setName] = useState('')
  const [text, setText] = useState('')
  const [problem, setProblem] = useState('')
  const field = useRef<HTMLInputElement>(null)
  const same = (a: string, b: string) => a.toLocaleLowerCase() === b.toLocaleLowerCase()
  const list = chosen ? (lists.find((item) => same(item.name, chosen)) ?? lists[0]) : undefined
  const naming = !list
  const target = list?.name ?? (name.trim() || words.defaultName)

  /** Adds what was written to the list shown, or to the new one. */
  async function add() {
    if (!text.trim()) return
    const failed = await run(() => window.lume.aggiungiLista(target, text))
    setProblem(failed)
    if (failed) return
    setText('')
    // A new list is shown once it exists: it is found by name in the next state.
    if (naming) {
      setChosen(target)
      setName('')
    }
  }

  return (
    <Sheet title={words.title} subtitle={words.subtitle}>
      <div className="space-y-3">
        <TickListChips shown={list?.id ?? null} onChoose={setChosen} />
        {!lists.length && (
          <EmptyState title={words.none} line={words.noneHint}>
            <button type="button" className="btn btn-solid" onClick={() => field.current?.focus()}>
              {words.begin}
            </button>
          </EmptyState>
        )}
        <form
          className="flex flex-wrap gap-2"
          onSubmit={(event) => {
            event.preventDefault()
            void add()
          }}
        >
          {naming && (
            <input
              className="field w-36"
              aria-label={words.listName}
              placeholder={words.defaultName}
              maxLength={TICK_LIST_NAME_MAX}
              value={name}
              onChange={(event) => setName(event.target.value)}
            />
          )}
          <input
            ref={field}
            className="field min-w-0 flex-1"
            aria-label={words.newItem}
            placeholder={words.addTo(target)}
            maxLength={TICK_ITEM_MAX}
            value={text}
            onChange={(event) => setText(event.target.value)}
          />
          <button type="submit" className="btn btn-outline">
            {words.add}
          </button>
        </form>
        {problem && <p className="text-xs text-red-300">{problem}</p>}
        {list && <TickListItems list={list} />}
      </div>
    </Sheet>
  )
}

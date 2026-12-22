// The menu of a card: as the model wrote it, with what the person changed, and its shopping list.
import { useMemo, useState } from 'react'
import { parseMenu, shoppingOf, type MenuDay, type MenuDish } from '../../../../shared/weekMenu'
import { useLanguage } from '../../language'
import { useTickLists } from '../lists/tickListsState'

/**
 * The state of the card of a menu.
 *
 * @param code - the JSON the model wrote
 * @returns the days, the people, the shopping and what changes them; null when the block cannot be read
 */
export function useWeekMenu(code: string) {
  const { lingua, testi } = useLanguage()
  const { run } = useTickLists()
  const written = useMemo(() => parseMenu(code), [code])
  // What was changed by hand: until then the card shows what the answer says, also while it is being written.
  const [edited, setEdited] = useState<MenuDay[] | null>(null)
  const [chosen, setChosen] = useState<number | null>(null)
  // What this card put in the list last: the new amounts take its place.
  const [sent, setSent] = useState<{ things: string[]; now: boolean }>({ things: [], now: false })
  const [problem, setProblem] = useState('')
  if (!written) return null
  const days = edited ?? written.days
  const base = written.people ?? 1
  const people = chosen ?? base
  const shopping = shoppingOf(days, people / base, lingua)
  const list = testi.lists.defaultName

  return {
    days,
    people,
    /** False when nobody said for how many: then it is how many times the amounts. */
    counted: written.people !== null,
    shopping,
    list,
    listed: sent.now,
    problem,
    setPeople: (next: number) => {
      setChosen(next)
      setSent((old) => ({ ...old, now: false }))
    },
    /** Changes a dish of a day. */
    change: (day: number, place: number, part: Partial<MenuDish>) => {
      const dishes = (all: MenuDish[]) => all.map((dish, index) => (index === place ? { ...dish, ...part } : dish))
      setEdited(days.map((one, index) => (index === day ? { ...one, dishes: dishes(one.dishes) } : one)))
      setSent((old) => ({ ...old, now: false }))
    },
    /** Puts the shopping in the list, in place of what this card put there before. */
    toList: async () => {
      const failed = await run(() => window.lume.mettiInLista(list, shopping, sent.things))
      setProblem(failed)
      if (!failed) setSent({ things: shopping, now: true })
    }
  }
}

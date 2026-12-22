/**
 * The «menu» block of an answer: what to cook for some days, with the ingredients of each dish. The model writes the
 * dishes; the amounts for more people and the shopping list are added up here. Logic only.
 */
import { MENU_DISHES_MAX, RECIPE_LINE_MAX, RECIPE_LINES_MAX, RECIPE_PEOPLE_MAX, WEEK_DAYS } from './limits'
import { fold } from './memorySearch'
import { stem } from './projectDocuments'
import { amountText, measuredFor } from './recipe'
import { isObject, isText, oneLine } from './validate'

/** A dish and what it takes. */
export type MenuDish = { name: string; ingredients: string[] }
/** A day of the menu: 0 is Monday. */
export type MenuDay = { day: number; dishes: MenuDish[] }
/** A menu. `people` is null when nobody said for how many. */
export type WeekMenu = { people: number | null; days: MenuDay[] }

/** How the days begin, in Italian and in English, Monday first. */
const DAYS = ['lun|mon', 'mar|tue', 'mer|wed', 'gio|thu', 'ven|fri', 'sab|sat', 'dom|sun'].map(
  (start) => new RegExp(`^(?:${start})`)
)

/** A dish as written: a name, or an object with its ingredients. */
function dishOf(value: unknown): MenuDish | null {
  if (isText(value))
    return oneLine(value, RECIPE_LINE_MAX) ? { name: oneLine(value, RECIPE_LINE_MAX), ingredients: [] } : null
  if (!isObject(value)) return null
  const name = oneLine(value.piatto ?? value.nome ?? value.titolo, RECIPE_LINE_MAX)
  const ingredients = (Array.isArray(value.ingredienti) ? value.ingredienti : [])
    .map((line) => oneLine(line, RECIPE_LINE_MAX))
    .filter(Boolean)
    .slice(0, RECIPE_LINES_MAX)
  return name ? { name, ingredients } : null
}

/**
 * Reads a «menu» block.
 *
 * @param source - the JSON the model wrote: `persone` and `giorni`, each with `giorno` and `piatti`, or with `pranzo`
 * and `cena`
 * @returns the menu, or null when no day has a dish
 */
export function parseMenu(source: string): WeekMenu | null {
  let parsed: unknown
  try {
    parsed = JSON.parse(source)
  } catch {
    return null
  }
  if (!isObject(parsed) || !Array.isArray(parsed.giorni)) return null
  const days = parsed.giorni.slice(0, WEEK_DAYS).flatMap((item, index): MenuDay[] => {
    if (!isObject(item)) return []
    const written = Array.isArray(item.piatti) ? item.piatti : [item.pranzo, item.cena]
    const dishes = written
      .map(dishOf)
      .filter((dish) => dish !== null)
      .slice(0, MENU_DISHES_MAX)
    const named = DAYS.findIndex((day) => day.test(fold(oneLine(item.giorno, 20))))
    return dishes.length ? [{ day: named < 0 ? index : named, dishes }] : []
  })
  const people = Number.parseInt(String(parsed.persone ?? ''), 10)
  return days.length ? { people: people >= 1 && people <= RECIPE_PEOPLE_MAX ? people : null, days } : null
}

/** The same thing written in two ways, «cipolla» and «Cipolle», has one key. */
const keyOf = (name: string): string =>
  fold(name)
    .split(/[^\p{L}\p{N}]+/u)
    .filter(Boolean)
    .map(stem)
    .join(' ')

/**
 * What to buy for a menu: the same ingredient once, with its amounts added up.
 *
 * @param days - the days as they are on the card; a dish without a name is left out
 * @param times - how many times the amounts, for another number of people
 * @param language - `it` or `en`, for the decimals
 * @returns a line for each thing, in the order they are met
 * @example shoppingOf(days, 1, 'it') // ['pasta, 540 g', 'uova, 6']
 */
export function shoppingOf(days: MenuDay[], times: number, language: string): string[] {
  const things = new Map<string, { name: string; amounts: Map<string, number>; taste: boolean }>()
  for (const { dishes } of days)
    for (const { name: dish, ingredients } of dishes) {
      if (!dish.trim()) continue
      for (const line of ingredients) {
        // An empty line is the one being written by hand.
        if (!line.trim()) continue
        const { value, unit, name } = measuredFor(line, times)
        const thing = things.get(keyOf(name)) ?? { name, amounts: new Map<string, number>(), taste: false }
        if (value === null) thing.taste ||= /q\.?\s?b\.?|quanto basta|to taste/i.test(line)
        // «cucchiaio» and «cucchiai» are one measure: the first way it was written stays.
        else {
          const same = [...thing.amounts.keys()].find((known) => stem(known) === stem(unit)) ?? unit
          thing.amounts.set(same, (thing.amounts.get(same) ?? 0) + value)
        }
        things.set(keyOf(name), thing)
      }
    }
  return [...things.values()].map(({ name, amounts, taste }) => {
    const all = [...amounts].map(([unit, value]) => amountText(value, unit, language)).join(' + ')
    return all || taste ? `${name}, ${all || (language === 'it' ? 'q.b.' : 'to taste')}` : name
  })
}

/** A menu for some days, asked in Italian or in English. */
const ASKED = /(?<!\p{L})men[uù](?!\p{L})/iu
const SOME_DAYS = /settiman|week|\bgiorni\b|\bdays\b/i

/**
 * What the model has to know to write a menu. It goes with the message that asks for one, not in the instructions
 * every chat pays for. ! No example with the backticks: see `chatPrompt`.
 *
 * @param text - what the person wrote
 * @returns the note, or an empty text when no menu is asked
 */
export function menuNote(text: string): string {
  if (!ASKED.test(text) || !SOME_DAYS.test(text)) return ''
  return (
    '\n\n[Nota di Fioca, non dell’utente] Se chiede un menu per più giorni, scrivi un solo blocco di codice di tipo ' +
    '«menu», con dentro solo JSON: persone (numero) e giorni, elenco di oggetti con giorno e piatti; ogni piatto è un ' +
    'oggetto con piatto (il nome) e ingredienti, elenco di testi. Ogni ingrediente comincia sempre dalla dose per tutte ' +
    'le persone, anche verdura e frutta: «240 g di pasta», «2 cipolle», «1 cespo di lattuga»; solo sale, olio e odori ' +
    'sono «q.b. di sale». Due piatti al giorno, pranzo e cena, se non dice altro; al massimo sei ingredienti l’uno, ' +
    'senza preparazione. Chiama lo stesso ingrediente sempre con lo stesso nome: la spesa la somma Fioca. Dopo il ' +
    'blocco una frase sola.'
  )
}

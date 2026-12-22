// The card of a recipe.
export const recipe = {
  title: 'Ricetta',
  /** @param people For how many. */
  people: (people: number) => (people === 1 ? '1 persona' : `${people} persone`),
  /** Shown when the recipe does not say for how many. @param times How many times the amounts. */
  times: (times: number) => `dosi × ${times}`,
  fewer: 'Meno persone',
  more: 'Più persone',
  ingredients: 'Ingredienti',
  steps: 'Preparazione',
  /** The button that starts a timer. @param minutes How long. */
  minutes: (minutes: number) => (minutes % 60 === 0 ? `${minutes / 60} h` : `${minutes} min`),
  /** @param minutes How long. */
  start: (minutes: number) => `Avvia un timer di ${minutes} minuti`,
  /** @param minutes How long is left. */
  left: (minutes: number) => `mancano ${minutes} min`,
  toList: 'Metti in lista',
  /** @param list The list the ingredients went into. */
  listed: (list: string) => `Nella lista «${list}»`,
  scaled: 'Dosi ricalcolate da Fioca: tempi e misura della teglia restano da valutare.',
  failed: 'Il computer non risponde: riprova.'
}

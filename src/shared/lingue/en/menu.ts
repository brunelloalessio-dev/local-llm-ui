// The card of a menu for some days.
import type { Testi } from '../it'

export const menu: Testi['menu'] = {
  title: 'Menu of the week',
  days: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'],
  short: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
  dish: (place) => (place === 0 ? 'First dish of the day' : `Dish ${place + 1}`),
  ingredients: 'Ingredients, one per line',
  nothing: 'Nothing',
  hint: 'Tap a day to change its dishes. A dish without a name is not bought.',
  things: (count) => (count === 1 ? '1 thing to buy' : `${count} things to buy, the same ones already added up`),
  shopping: 'To buy'
}

// The card of a menu for some days.
export const menu = {
  title: 'Menu della settimana',
  /** Monday first. */
  days: ['lunedì', 'martedì', 'mercoledì', 'giovedì', 'venerdì', 'sabato', 'domenica'],
  short: ['lun', 'mar', 'mer', 'gio', 'ven', 'sab', 'dom'],
  dish: (place: number) => (place === 0 ? 'Primo piatto del giorno' : `Piatto ${place + 1}`),
  ingredients: 'Ingredienti, uno per riga',
  /** Shown closed when a day was emptied. */
  nothing: 'Niente',
  hint: 'Tocca un giorno per cambiare i piatti. Un piatto senza nome non si compra.',
  things: (count: number) =>
    count === 1 ? '1 cosa da comprare' : `${count} cose da comprare, quelle uguali già sommate`,
  shopping: 'Da comprare'
}

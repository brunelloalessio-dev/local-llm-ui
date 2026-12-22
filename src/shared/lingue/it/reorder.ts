// Putting things in order by dragging, or from the keyboard.
export const reorder = {
  /** The grip of a row. @param name what the row is */
  move: (name: string) => `Sposta «${name}»`,
  /** What a screen reader says on a grip. */
  instructions:
    'Premi spazio per prendere la riga, le frecce per spostarla, di nuovo spazio per lasciarla, Esc per annullare.',
  /** @param place counted from 1, @param total how many rows */
  taken: (place: number, total: number) => `Riga presa, posto ${place} di ${total}.`,
  over: (place: number, total: number) => `Posto ${place} di ${total}.`,
  left: (place: number, total: number) => `Lasciata al posto ${place} di ${total}.`,
  back: 'Rimessa dov’era.'
}

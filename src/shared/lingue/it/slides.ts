// The card of a presentation.
export const slides = {
  title: 'Presentazione',
  /** @param count How many slides. */
  count: (count: number) => (count === 1 ? '1 diapositiva' : `${count} diapositive`),
  /** Read out before what is on the slide. @param number Which one. */
  slide: (number: number) => `Diapositiva ${number}: `,
  hint: 'Tocca una diapositiva per correggerla.',
  heading: 'Titolo',
  /** @param most How many at most. */
  points: (most: number) => `Punti, uno per riga (al massimo ${most})`,
  remove: 'Togli questa',
  save: 'Salva .pptx',
  fileName: 'presentazione'
}

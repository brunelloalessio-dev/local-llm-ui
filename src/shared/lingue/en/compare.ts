// Comparing two attached documents: the button and the panel.
export const compare = {
  open: 'Compare',
  close: 'Close',
  title: 'Comparison',
  previous: 'Previous change',
  next: 'Next change',
  cut: 'A document was too long: the comparison stops where it was cut.',
  /** @param count Places that changed. */
  changes: (count: number) => (count === 0 ? 'They are the same' : count === 1 ? '1 change' : `${count} changes`)
}

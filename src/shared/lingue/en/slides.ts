// The card of a presentation.
export const slides = {
  title: 'Presentation',
  /** @param count How many slides. */
  count: (count: number) => (count === 1 ? '1 slide' : `${count} slides`),
  /** Read out before what is on the slide. @param number Which one. */
  slide: (number: number) => `Slide ${number}: `,
  hint: 'Tap a slide to correct it.',
  heading: 'Title',
  /** @param most How many at most. */
  points: (most: number) => `Points, one per line (at most ${most})`,
  remove: 'Remove this one',
  save: 'Save .pptx',
  fileName: 'presentation'
}

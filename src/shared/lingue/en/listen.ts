// Listening to a document: the bar under it.
import type { Testi } from '../it'

export const listen: Testi['listen'] = {
  start: 'Listen',
  resume: 'Resume listening',
  fromHere: 'Listen from here',
  pause: 'Pause',
  play: 'Listen',
  previous: 'Previous sentence',
  next: 'Next sentence',
  speed: (speed) => `Speed: ${speed}×`,
  close: 'Close listening',
  bar: 'Listening to the document',
  page: (page, total) => `Page ${page} of ${total}`,
  chapter: (chapter, total) => `Chapter ${chapter} of ${total}`,
  left: (minutes) => (minutes === 1 ? 'about a minute' : `about ${minutes} minutes`),
  leftHours: (hours, minutes) =>
    `about ${hours === 1 ? 'an hour' : `${hours} hours`}${minutes ? ` and ${minutes} minutes` : ''}`,
  cut: 'only the part Fioca read',
  silent: 'There is no voice here that can read.'
}

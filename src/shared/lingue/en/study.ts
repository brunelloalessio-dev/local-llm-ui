// Study cards drawn from a document: the card under the answer, studied one at a time.
import type { Testi } from '../it'

export const study: Testi['study'] = {
  title: 'Study cards',
  position: (at, total) => `${at} of ${total}`,
  show: 'Show the answer',
  knew: 'I knew it',
  again: 'Review again',
  done: (known, total) => `Done: you knew ${known} of ${total}.`,
  review: (count) => (count === 1 ? 'Review the missed one' : `Review the ${count} missed`),
  restart: 'Start over',
  reviewMenu: 'Review the missed ones',
  dueMenu: (count) => `Due for review today · ${count}`
}

// Study cards drawn from a document: the card under the answer, studied one at a time.
import type { Testi } from '../it'

export const study: Testi['study'] = {
  title: 'Study cards',
  position: (at, total) => `${at} of ${total}`,
  show: 'Show the answer',
  replyLabel: 'Write your answer, if you like',
  check: 'Correct',
  yours: (text) => `You wrote: ${text}`,
  missing: (list) => `Missing: ${list}`,
  complete: 'Everything essential was there.',
  knew: 'I knew it',
  again: 'Review again',
  done: (known, total) => `Done: you knew ${known} of ${total}.`,
  review: (count) => (count === 1 ? 'Review the missed one' : `Review the ${count} missed`),
  restart: 'Start over',
  reviewMenu: 'Review the missed ones',
  dueMenu: (count) => `Due for review today · ${count}`,
  today: 'Today’s cards',
  voice: {
    title: 'Quiz me aloud',
    right: 'Right, everything essential was there.',
    answer: (answer) => `The answer: ${answer}`,
    how: 'Say “I knew it” or “review again”.',
    close: 'Close'
  },
  loading: 'Getting the cards ready…',
  none: 'You are done for today. The others come back in the next days.',
  fromChat: (title) => `From the chat “${title}”`,
  away: (days) => (days === 1 ? 'If you knew it, it is back tomorrow.' : `If you knew it, it is back in ${days} days.`),
  unreachable: 'The computer does not answer: this is not saved. Try again.'
}

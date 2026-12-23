// The review of a book, a chapter a day.
import type { Testi } from '../it'

export const bookReview: Testi['bookReview'] = {
  open: 'Review',
  openOf: (name) => `Review “${name}”, a chapter a day`,
  title: (name) => `Review: ${name}`,
  subtitle: 'A chapter a day: ten lines, the map and five cards.',
  position: (at, total) => `${at} of ${total}`,
  today: (at, total) => `Today · chapter ${at} of ${total}`,
  other: (at, total) => `Chapter ${at} of ${total}`,
  previous: 'Previous chapter',
  next: 'Next chapter',
  prepare: 'Prepare the chapter',
  preparing: 'Reading the chapter…',
  part: (part, total) => (total > 1 ? `Reading the chapter, part ${part} of ${total}…` : 'Reading the chapter…'),
  stop: 'Stop',
  lines: 'In short',
  linesNote: 'Click a line to open the book where it says so.',
  openLine: (line) => `Open the book where it says: ${line}`,
  map: 'Map of the chapter',
  partial: 'The chapter is very long: I read only a part of it.',
  cards: (count) => (count === 1 ? '1 card from today' : `${count} cards from today`),
  cardsNote: 'The cards go to a chat of the project, which the phone can see too.',
  noCards: 'No reliable card came out of this chapter.',
  skip: 'Skip',
  skipped: 'Chapter skipped.',
  done: 'Done: the cards are in “Today’s cards”.',
  study: 'Open today’s cards',
  tomorrow: 'The next chapter is for tomorrow.',
  goOn: 'Go on to the next now',
  over: 'You finished the book. Its cards keep coming back in “Today’s cards”.',
  none: 'I find no chapters in this document.',
  problems: {
    online: 'It needs a model that stays on this computer: the book does not leave it.',
    busy: 'The model is doing something else. Try again in a moment.',
    model: 'The model does not answer. Check that it is on.',
    unread: 'The model wrote nothing about this chapter that is really in the book. Try again.',
    gone: 'The book is gone, or has changed.',
    stopped: ''
  },
  chat: (name) => `Review: ${name}`,
  asked: (chapter) => `Cards of the chapter “${chapter}”`,
  cardsReady: (count, chapter) =>
    `${count === 1 ? 'One card' : `${count} cards`} from the chapter “${chapter}”. They come back by themselves in **Today’s cards**.`
}

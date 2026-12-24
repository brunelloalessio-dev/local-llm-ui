import type { Testi } from '../it'

export const paper: Testi['paper'] = {
  button: 'Photograph a paper',
  request: 'Look at this photo: what is it?',
  title: 'Photographed paper',
  exercise: {
    title: 'Help me, but don’t tell me',
    start: 'Write what you know and what it asks, then look for what links them.',
    count: (at, total) => (at === total ? 'Last hint' : `Hint ${at} of ${total}`),
    label: 'Your result',
    check: 'Check',
    next: 'Another hint',
    tell: 'Tell me the result',
    result: (result) => `Result: ${result}`,
    right: 'Right!',
    part: 'Right, but one is missing.',
    wrong: 'Not this one. Try again, or take another hint.',
    unsure: 'Only the model found this result: Fioca could not check it.'
  },
  answer: {
    exercise: 'I will help you, but I will not tell you the result.',
    fridge: {
      list: 'Shopping',
      seen: (things) => `In the photo I see: ${things}.`,
      all: 'You have everything.',
      buy: (things) => `Not in the photo: **${things}**.`,
      staples: 'I take salt, pepper, oil and water for granted.'
    },
    check: 'number to check',
    card: (name) => (name ? `${name}: here is what it says.` : 'Here is what it says.'),
    receipt: 'It is a receipt: check the card below.',
    table: (title) => `${title ? `${title}: here is` : 'Here is'} the table of the photo.`,
    contact: 'It is a business card: check the details before saving it.'
  },
  table: {
    title: 'Table from the photo',
    size: (rows, columns) => `${rows} rows, ${columns} columns`,
    doubts: (count) => (count === 1 ? '1 cell to check' : `${count} cells to check`),
    sure: 'Read twice: the numbers match.',
    missing: 'The photo has at least one row that is missing here.',
    more: (count) => (count === 1 ? 'and one more row' : `and ${count} more rows`),
    check: (cell) => `${cell || 'empty'}, to check`,
    right: 'It is right'
  },
  amount: 'Amount in euros',
  notice: {
    exact: 'Amount taken from the pagoPA QR code.',
    other: (sum: string) => `This notice code is for ${sum} euros.`,
    code: 'pagoPA notice code',
    creditor: 'Tax code of the office',
    copy: 'Copy the notice code',
    copied: 'Copied'
  },
  byWhen: 'By when',
  sameDay: 'Check that it is the same date.',
  noDay: 'I found no date. If there is one, write it yourself.',
  notSeen: 'I can’t find this date in the photo: look at it closely.',
  past: 'This date is already past.',
  crop: 'The part of the photo with the date',
  openPhoto: 'Open the photo',
  todo: 'What to do',
  twoWays: 'Read in two ways. Which one is right?',
  once: 'Read by one side only. Is it right?',
  right: (value) => `Right: ${value}`,
  remind: 'Remind me',
  keep: 'Put in the project',
  put: 'Put',
  cancel: 'Cancel',
  reply: 'Reply',
  replyRequest: 'Write a letter in reply to this paper.',
  project: 'Project',
  kept: (document, project) => `“${document}” is in the project ${project}.`,
  reminded: (day) => `Reminder added for ${day}.`,
  remindedFile: (day) => `A file for the calendar was opened, for ${day}.`,
  legal: 'Fioca tells you what is written. It gives no legal advice.',
  check: 'Check date, amount and project.'
}

import type { Testi } from '../it'

export const paper: Testi['paper'] = {
  button: 'Photograph a paper',
  request: 'What came in the mail?',
  title: 'Photographed paper',
  answer: {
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
  legal: 'Fioca tells you what is written. It gives no legal advice.',
  check: 'Check date, amount and project.'
}

import type { Testi } from '../it'

export const dossier: Testi['dossier'] = {
  menu: 'Dossier',
  title: (name) => `Dossier: ${name}`,
  subtitle: 'Documents, deadlines, spending and contacts put together by Fioca.',
  empty: 'Nothing yet. Add a policy, a receipt or a bill to the project.',
  covers: { policy: 'Insurance', contract: 'Contract' },
  until: (what) => `${what} until`,
  untilPast: (what) => `${what}: expired on`,
  spent: (year) => `Spent in ${year}`,
  before: (year, amount) => `In ${year}: ${amount}`,
  next: 'Next deadline',
  count: (documents) => (documents === 1 ? '1 document' : `${documents} documents`),
  openAt: (document) => `Open “${document}”`,
  page: (page) => `p. ${page}`,
  documents: 'Documents',
  kinds: {
    policy: 'Policies',
    contract: 'Contracts',
    bill: 'Bills',
    receipt: 'Receipts',
    letter: 'Letters received',
    other: 'Others',
    unread: 'To read'
  },
  timeline: {
    title: 'Timeline',
    month: (month, count) => `${month}: ${count === 1 ? '1 thing' : `${count} things`}`,
    months: 'Months',
    added: 'Document added',
    chat: 'Open the chat'
  },
  days: 'Deadlines and dates',
  past: 'already past',
  sums: 'Spending',
  noDay: 'no date',
  undated: (count) => (count === 1 ? '1 sum without a date not counted' : `${count} sums without a date not counted`),
  toPay: 'to pay',
  people: 'Contacts',
  letters: 'Letters written',
  chats: 'Chats',
  read: (count) => (count === 1 ? 'Read 1 new document' : `Read ${count} new documents`),
  readNote: 'The model reads them once, here on the computer. Every number is checked again in the document.',
  reading: (name, at, total) => `Reading ${at} of ${total}: ${name}`,
  stop: 'Stop',
  problems: {
    online: 'The model of the project is online: the documents stay here and it does not read them.',
    busy: 'The model is answering in a chat. Try again in a moment.',
    model: 'The model does not answer. Check that it is on and try again.',
    unread: 'One document was not read well: try again. Until then its spending does not count.',
    gone: 'That document is gone, or has changed.'
  },
  onComputer: 'Deadlines and spending are shown in the Fioca window on the computer.',
  note: 'Only spending with a date counts, up to today.'
}

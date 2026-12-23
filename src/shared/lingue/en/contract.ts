import type { Testi } from '../it'

export const contract: Testi['contract'] = {
  title: 'Contract check',
  answer: (found) =>
    found
      ? 'Here is what the contract says, in its own words.'
      : 'I found nothing in this document of what one checks in a contract.',
  kinds: {
    length: 'Length',
    renewal: 'Renewal',
    cancel: 'Cancelling',
    penalty: 'Penalties',
    hidden: 'Other costs'
  },
  missing: 'not there',
  missingSoFar: 'not found in the part I read',
  page: (page) => `p. ${page}`,
  open: 'open',
  openAt: (quote) => `Open the document where it says “${quote}”`,
  notSure: 'I can’t find these words in the document: check it.',
  cancelBy: (day) => `Last day to cancel: ${day}.`,
  partial: 'The document is long: I read only the first part of it.',
  note: 'Fioca tells you what is written. It gives no legal advice.'
}

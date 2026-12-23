// The card of two or three quotes side by side.
import type { Testi } from '../it'

export const quotes: Testi['quotes'] = {
  title: 'Quotes side by side',
  item: 'Item',
  missing: 'missing',
  tax: 'VAT',
  vat: {
    in: (rate) => (rate === null ? 'VAT included' : `${rate}% VAT included`),
    out: (rate) => (rate === null ? 'VAT excluded' : `${rate}% VAT excluded`),
    unknown: () => 'VAT not said'
  },
  unsaid: 'not said',
  total: 'Total done again by Fioca',
  written: 'Total written',
  wrong: (firm, sum, written) => `${firm}: the items add up to €${sum}, the quote says €${written}.`,
  lacks: (firm, items) => `Not in ${firm}: ${items}.`,
  noRate: (firm) => `${firm}: VAT is to be added, but the quote does not say how much.`,
  noVat: (firm) => `${firm}: it does not say whether VAT is included. Ask before comparing the totals.`,
  unknown: (amounts) => `Check these amounts: I can’t find them in the documents (${amounts}).`,
  note: 'The model matched the items, Fioca did the sums.',
  write: (firm) => `Write to ${firm}`,
  letter: {
    hello: 'Good morning,',
    subject: (title) => `Quote${title ? `: ${title}` : ''}`,
    about: (title, total) => `about your quote${title ? ` (“${title}”)` : ''} of €${total}:`,
    wrong: (total, written) => `the items add up to €${total}, but the total written is €${written}. Which one holds?`,
    noVat: 'is VAT included in the price?',
    noRate: 'VAT is to be added: at which rate?',
    lacks: (items) => `I cannot find: ${items}. Are they included, or added to the price?`,
    confirm: 'please confirm the price and how long the work takes.',
    closing: 'Kind regards'
  }
}

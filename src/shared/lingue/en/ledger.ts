import type { Testi } from '../it'

export const ledger: Testi['ledger'] = {
  menu: 'Spending and purchases',
  title: 'Spending and purchases',
  subtitle: 'From the papers you keep in your projects.',
  tabs: { spending: 'Spending', things: 'My things' },
  year: 'Year',
  total: 'Total',
  count: (lines) => (lines === 1 ? '1 expense' : `${lines} expenses`),
  outside: (count) => `${count} not in the total`,
  all: 'All',
  categories: { bills: 'Bills', shopping: 'Shopping', insurance: 'Insurance and contracts', other: 'Other' },
  months: 'Month by month',
  month: (month, amount) => `${month}: ${amount}`,
  allMonths: 'The whole year',
  none: 'Nothing spent here.',
  empty: 'Nothing yet',
  emptyHint: 'Photograph a receipt or a bill and put it in a project.',
  out: 'Not in the total',
  why: {
    undated: () => 'no date',
    later: () => 'still to pay',
    double: (twin) => `already counted: ${twin}`
  },
  sheet: 'Open in the sheet',
  sheetName: (year) => `Spending ${year}`,
  head: ['Day', 'What', 'Category', 'Project', 'Euros', 'Document'],
  thingsHint: 'Write “I bought…” with the photo of the receipt, and keep it with its warranty.',
  noPrice: 'price not found',
  warranty: (day) => `under warranty until ${day}`,
  warrantyOver: (day) => `warranty ended on ${day}`
}

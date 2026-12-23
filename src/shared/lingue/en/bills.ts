import type { BillCause } from '../../billsCompare'
import type { Testi } from '../it'

const CAUSES: Record<BillCause, string> = { price: 'the price', use: 'the use', fixed: 'the fixed part', same: '' }

export const bills: Testi['bills'] = {
  title: 'Bills side by side',
  compared: (count) => `Read and compared ${count} bills`,
  count: (count) => (count === 1 ? '1 bill' : `${count} bills`),
  kinds: { light: 'Electricity', gas: 'Gas' },
  verdict: (cause, up) =>
    cause === 'same' ? 'It costs the same' : `Mostly ${CAUSES[cause]} went ${up ? 'up' : 'down'}`,
  perDay: (amount, up) => `€${amount} a day ${up ? 'more' : 'less'}`,
  against: { year: 'than a year before', before: 'than the bill before' },
  parts: (price, use, fixed) => `Price ${price}, use ${use}, fixed part ${fixed}.`,
  alone: 'It takes two complete bills to say what changed.',
  settled: 'It settles past months: not compared',
  year: {
    title: 'Next 12 months',
    about: (euros) => `about €${euros}`,
    missing: (months) =>
      months === 1 ? 'It takes one more month of bills' : `It takes ${months} more months of bills`,
    old: (day) => `The last bill is of ${day}: too old`,
    mixed: 'Two supplies together: no estimate',
    from: (count, from, to) =>
      `The use of ${count} ${count === 1 ? 'bill' : 'bills'}, from ${from} to ${to}, at the price of the last one.`
  },
  noPeriod: 'Period not found',
  noUse: 'use not found',
  noTotal: 'total not found',
  noFixed: 'fixed part not found',
  fixed: (amount) => `fixed €${amount}`,
  openAt: (figure, document) => `${figure}: open ${document}`,
  note: 'Euros a unit = total ÷ use. The comparison is by the day: the price is (total − fixed part) ÷ use.',
  head: [
    'Supply',
    'Firm',
    'From',
    'To',
    'Use',
    'Unit',
    'Total €',
    '€ a unit',
    'Fixed part €',
    'Settlement',
    'Document'
  ],
  yes: 'yes',
  write: (supply) => `Write to the supplier (${supply.toLowerCase()})`,
  letter: {
    hello: 'Good morning,',
    subject: (kind, code) =>
      `${kind === 'gas' ? 'Gas' : 'Electricity'} bill${code ? ` (${code})` : ''}: request for clarification`,
    account: (what, code) =>
      `${{ client: 'customer code', contract: 'contract number', pod: 'POD', pdr: 'PDR' }[what]} ${code}`,
    supply: (kind, account) =>
      `I am writing about my ${kind === 'gas' ? 'gas' : 'electricity'} supply${account ? `, ${account}` : ''}.`,
    period: (from, to) => ` from ${from} to ${to}`,
    bill: (period, total, use) => `The bill${period} is €${total}${use ? `, for ${use} used` : ''}.`,
    moved: (amount, up, against) =>
      `Compared with ${against === 'year' ? 'a year before' : 'the previous bill'} the cost went ${up ? 'up' : 'down'} by €${amount} a day.`,
    ask: 'Please tell me how it is worked out and which price conditions apply to my contract.',
    closing: 'Kind regards'
  }
}

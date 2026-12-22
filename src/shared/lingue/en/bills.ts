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
  yes: 'yes'
}

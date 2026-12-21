// The card of the charges that come back in a bank statement.
import type { Testi } from '../it'

export const recurring: Testi['recurring'] = {
  title: 'Charges that come back',
  locale: 'en-GB',
  perYear: (amount) => `€${amount} a year`,
  count: (count) => (count === 1 ? 'One charge that repeats' : `${count} charges that repeat`),
  every: (months) =>
    ({ 1: 'every month', 2: 'every 2 months', 3: 'every 3 months', 6: 'every 6 months', 12: 'every year' })[months] ??
    '',
  last: (day) => `last ${day}`,
  rise: (from, to) => `from €${from} to €${to}`,
  ended: 'stopped',
  cut: 'The file was cut: some may be missing.',
  note: 'Fioca does the sums, at today’s price. A monthly charge counts from three payments up.',
  columns: { name: 'Who', every: 'Every', average: 'Average', last: 'Last', yearly: 'A year', total: 'Total' },
  sheet: 'Open as sheet',
  excel: 'Excel'
}

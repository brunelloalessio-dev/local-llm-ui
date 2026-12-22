// The bills of light and gas put side by side (`shared/bills.ts`, `shared/billsCompare.ts`).
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { asksForBills, readBill } from '../src/shared/bills'
import { billsFrom, billsGrid, compareBills } from '../src/shared/billsCompare'
import { BILLS, billText } from './billFiles'

const rows = () => BILLS.flatMap(({ name, pages }) => readBill({ name, text: billText(pages) }))

test('each figure of a bill is read with its page, whatever the layout', () => {
  const [first, , settled, gas] = rows()
  assert.deepEqual(first, {
    kind: 'light',
    firm: 'Energia Chiara',
    document: 'luce-gennaio.pdf',
    period: { from: '2026-01-01', to: '2026-02-28', page: 1 },
    use: { amount: 300, unit: 'kWh', page: 2 },
    total: { cents: 9800, page: 1 },
    fixed: { cents: 2000, page: 2 }
  })
  assert.equal(settled.settled, true)
  assert.deepEqual(gas, {
    kind: 'gas',
    firm: 'GasNord',
    document: 'gas_inverno.pdf',
    period: { from: '2025-12-01', to: '2026-01-31', page: 1 },
    use: { amount: 1050.5, unit: 'Smc', page: 1 },
    total: { cents: 120450, page: 1 }
  })
})

test('a figure that is not there, or is there twice in two ways, stays empty', () => {
  const read = (text: string) => readBill({ name: 'b.pdf', text })[0]
  const bare = read('Bolletta luce. Totale da pagare 50,00 €. Consumo annuo 2.100 kWh')
  assert.equal(bare.use, undefined)
  assert.equal(bare.period, undefined)
  assert.equal(bare.fixed, undefined)
  assert.equal(
    read('Bolletta. Consumo fatturato 90 kWh. Totale da pagare 50,00 € Totale da pagare 70,00 €').total,
    undefined
  )
  // The amount of another line is not the one of this line.
  assert.equal(
    read('Bolletta. Consumo fatturato 90 kWh. Totale da pagare 50,00 €. Quota fissa: vedi retro. Quota consumi 31,00 €')
      .fixed,
    undefined
  )
  assert.equal(
    read('Bolletta. Consumo fatturato 90 kWh. Totale da pagare 50,00 €. Ricalcoli 0,00 €').settled,
    undefined
  )
  assert.deepEqual(readBill({ name: 'contratto.pdf', text: 'Contratto di affitto. Totale da pagare 500,00 €' }), [])
})

test('it says whether the price or the use went up, by the day, and leaves a settlement out', () => {
  const { groups } = compareBills(rows())!
  const [light, gas] = groups
  assert.deepEqual([light.bills.length, gas.bills.length], [3, 1])
  const { change } = light
  assert.equal(change?.cause, 'price')
  assert.equal(change?.against, 'before')
  assert.deepEqual([change?.from, change?.to], ['2026-02-28', '2026-04-30'])
  // The three parts make the whole difference of a day.
  assert.ok(change && Math.abs(change.price + change.use + change.fixed - change.day) < 1e-9)
  assert.ok(change.price > 0 && change.use < 0)
  assert.equal(gas.change, undefined)
})

test('the same months of the year before are a better comparison than the bill before', () => {
  const bill = (from: string, to: string, use: number, total: string) =>
    readBill({
      name: `${from}.pdf`,
      text: `Bolletta luce. Periodo dal ${from} al ${to}. Consumo fatturato ${use} kWh. Totale da pagare ${total} €`
    })
  const { groups } = compareBills([
    ...bill('01/01/2025', '28/02/2025', 200, '60,00'),
    ...bill('01/11/2025', '31/12/2025', 300, '90,00'),
    ...bill('01/01/2026', '28/02/2026', 300, '90,00')
  ])!
  assert.equal(groups[0].change?.against, 'year')
  assert.equal(groups[0].change?.cause, 'use')
})

test('one bill is not a comparison; the grid keeps the holes, and a saved card is checked', () => {
  assert.equal(compareBills(rows().slice(0, 1)), null)
  const found = compareBills(rows())!
  const words = {
    kinds: { light: 'Luce', gas: 'Gas' },
    head: [
      'Fornitura',
      'Ditta',
      'Dal',
      'Al',
      'Consumo',
      'Unità',
      'Totale',
      'A unità',
      'Quota fissa',
      'Conguaglio',
      'Documento'
    ],
    yes: 'sì'
  }
  const grid = billsGrid(found, words)
  assert.deepEqual(grid[1], [
    'Luce',
    'Energia Chiara',
    '01/01/2026',
    '28/02/2026',
    '300',
    'kWh',
    '98,00',
    '0,327',
    '20,00',
    '',
    'luce-gennaio.pdf'
  ])
  assert.deepEqual(grid[4].slice(4, 10), ['1050,5', 'Smc', '1.204,50', '1,147', '', ''])
  assert.deepEqual(billsFrom(JSON.parse(JSON.stringify(found))), found)
  assert.equal(billsFrom({ groups: [{ kind: 'light', bills: [{ document: 3 }] }] }), undefined)
})

test('the question names the bills, in both languages', () => {
  for (const text of [
    'Confronta le bollette',
    'perché la bolletta della luce è salita?',
    'compare my electricity bills'
  ])
    assert.equal(asksForBills(text), true, text)
  for (const text of ['Quanto fa 3 per 4?', 'the bill of rights']) assert.equal(asksForBills(text), false, text)
})

test('a credit, a daily average and the dates of the contract are not the figures of the bill', () => {
  const read = (text: string) => readBill({ name: 'b.pdf', text: `Bolletta luce. ${text}` })[0]
  assert.equal(read('Consumo fatturato 90 kWh. Totale da pagare: -23,10 €').total, undefined)
  assert.equal(read('Consumo fatturato 90 kWh. Totale da pagare: € −23,10').total, undefined)
  assert.equal(read('Consumo medio giornaliero: 7,5 kWh. Totale da pagare 50,00 €').use, undefined)
  assert.equal(read('Consumo: medio mensile 95 kWh. Totale da pagare 50,00 €').use, undefined)
  const { period } = read(
    'Periodo: gennaio - febbraio 2026. Condizioni valide dal 01/03/2025 al 28/02/2026. Consumo fatturato 90 kWh. Totale da pagare 50,00 €'
  )
  assert.deepEqual([period?.from, period?.to], ['2026-01-01', '2026-02-28'])
})

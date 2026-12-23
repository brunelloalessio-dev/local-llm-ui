import assert from 'node:assert/strict'
import { test } from 'node:test'
import { readBill } from '../src/shared/bills'
import { compareBills, billsFrom } from '../src/shared/billsCompare'
import { parseLetter, checkLetter } from '../src/shared/letter'
import { billLetter, quoteLetter } from '../src/shared/letterDrafts'
import { it } from '../src/shared/lingue/it'
import { parseQuotes } from '../src/shared/quotes'
import { BILLS, billText } from './billFiles'

const writers = { day: (key: string) => key, money: (cents: number) => (cents / 100).toFixed(2), number: String }

test('the account number of a bill is read and survives the saved card', () => {
  const [bill] = readBill({ name: 'b.pdf', text: 'Bolletta luce. Codice cliente: 00123456. Totale da pagare 50,00 €' })
  assert.deepEqual(bill.account, { what: 'client', code: '00123456', page: null })
  const [second] = readBill({ name: 'b.pdf', text: 'Bolletta gas. PDR 01234567890123. Totale da pagare 50,00 €' })
  assert.equal(second.account?.what, 'pdr')
  const both = compareBills([bill, { ...second, kind: 'light', document: 'c.pdf' }])
  assert.deepEqual(billsFrom(both)?.groups[0].bills[0].account, bill.account)
})

test('the letter to the firm carries the figures of the card', () => {
  const rows = BILLS.flatMap(({ name, pages }) => readBill({ name, text: billText(pages) }))
  const [light] = compareBills(rows)!.groups
  light.bills[light.bills.length - 1].account = { what: 'contract', code: 'AB-99812', page: 1 }
  const code = billLetter(light, it.bills.letter, writers)
  const letter = parseLetter(code)!
  assert.equal(letter.recipient, 'Energia Chiara')
  assert.match(letter.subject, /Bolletta della luce \(AB-99812\)/)
  assert.match(letter.body, /numero di contratto AB-99812/)
  assert.match(letter.body, /€ al giorno/)
  // Checked as Fioca's own words: nothing is blanked.
  assert.equal(checkLetter(letter, code, false).letter.body, letter.body)
})

test('the letter to a firm of the quotes asks what Fioca found unclear', () => {
  const quotes = parseQuotes(
    JSON.stringify({
      titolo: 'Bagno',
      ditte: [
        { nome: 'Rossi', iva: 'non detta', totale: 900 },
        { nome: 'Bianchi', iva: 'inclusa' }
      ],
      voci: [
        { voce: 'Piastrelle', importi: [500, 600] },
        { voce: 'Sanitari', importi: [null, 200] }
      ]
    })
  )!
  const money = writers.money
  const rossi = parseLetter(quoteLetter(quotes, 0, it.quotes.letter, money))!
  assert.equal(rossi.recipient, 'Rossi')
  assert.match(rossi.body, /comprende l’IVA/)
  assert.match(rossi.body, /non trovo: Sanitari/)
  assert.match(parseLetter(quoteLetter(quotes, 1, it.quotes.letter, money))!.body, /confermarmi il prezzo/)
})

// The deadlines found in the documents of the projects: few and right, never guessed.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { documentDeadlines, reminderDay, warrantyEnd } from '../src/shared/deadlines'

const now = new Date(2026, 11, 22, 15)
const found = (text: string, name = 'carta.pdf') =>
  documentDeadlines({ id: 'd', name, text, addedAt: 1 }, now).map(({ day, kind, page }) => [day, kind, page])

test('a date counts when a word of deadline leads to it, with its page', () => {
  assert.deepEqual(
    found('[pagina 1]\nPolizza auto.\n\n[pagina 2]\nLa polizza scade il 14 febbraio 2027 alle ore 24.'),
    [['2027-02-14', 'expiry', 2]]
  )
  assert.deepEqual(found('Data di scadenza: 14/02/2027'), [['2027-02-14', 'expiry', null]])
  assert.deepEqual(found('Il contratto si rinnova il 01/03/2027.'), [['2027-03-01', 'renewal', null]])
  assert.deepEqual(found('Pagare entro il 15/01/2027 la somma di 80,00 euro.'), [['2027-01-15', 'payment', null]])
  assert.deepEqual(found('La polizza scadrà il 14/02/2027.'), [['2027-02-14', 'expiry', null]])
  assert.deepEqual(found('Effetto dalle ore 24.00 del 14/01/2027 Scadenza alle ore 24.00 del 14/02/2027'), [
    ['2027-02-14', 'expiry', null]
  ])
  assert.deepEqual(found('The policy expires on 14/02/2027.'), [['2027-02-14', 'expiry', null]])
})

test('other dates are left alone', () => {
  for (const text of [
    'Nato a Milano il 14/02/2027.',
    'Contratto firmato il 12/01/2027, con scadenza da concordare.',
    'Decorrenza dal 01/02/2027. Emessa il 05/02/2027.',
    'Scaduta il 14/02/2020.',
    'La polizza scade il 14/02/2036.',
    'Assemblea del 20/01/2027: si parla di scadenze.',
    'Scadenza 30/02/2027.',
    'Senza scadenza. Riunione il 20/01/2027.'
  ])
    assert.deepEqual(found(text), [], text)
})

test('two dates after the same word: only the nearest counts', () => {
  assert.deepEqual(found('Scadenza 14/02/2027, emessa il 14/01/2027.'), [['2027-02-14', 'expiry', null]])
  assert.deepEqual(found('Dal 14/01/2027 scade il 14/02/2027'), [['2027-02-14', 'expiry', null]])
})

test('a contract with a notice gives the last day to cancel too', () => {
  assert.deepEqual(found('[pagina 1]\nScadenza 01/03/2027.\n\n[pagina 3]\nDisdetta con preavviso di 60 giorni.'), [
    ['2026-12-31', 'cancel', 3],
    ['2027-03-01', 'expiry', 1]
  ])
  // The last day is gone: only the end is left.
  assert.deepEqual(found('Scadenza 01/02/2027. Preavviso di 60 giorni.'), [['2027-02-01', 'expiry', null]])
})

test('a warranty is counted from the purchase, when both are said once', () => {
  assert.equal(
    warrantyEnd('Data di acquisto: 03/05/2025. Garanzia 24 mesi.')?.toDateString(),
    new Date(2027, 4, 3).toDateString()
  )
  assert.equal(
    warrantyEnd('Acquistato il 31/08/2026, garanzia di 6 mesi')?.toDateString(),
    new Date(2027, 1, 28).toDateString()
  )
  assert.equal(
    warrantyEnd('Garanzia di 2 anni. Data acquisto 03/05/2025')?.toDateString(),
    new Date(2027, 4, 3).toDateString()
  )
  assert.equal(warrantyEnd('Garanzia 24 mesi.'), null)
  assert.equal(warrantyEnd('Data di acquisto: 03/05/2025. Garanzia 24 mesi. Estensione di garanzia 60 mesi.'), null)
  assert.deepEqual(found('Lavatrice. Data di acquisto: 03/05/2025. Garanzia 24 mesi.'), [
    ['2027-05-03', 'warranty', null]
  ])
})

test('a sheet counts only the dates of a column of deadlines, each with the name of its line', () => {
  const sheet =
    'Foglio «Casa»\nVoce\tPagato il\tScadenza\nBollo\t2027-01-02\t2027-01-31\nGas\t\t2027-02-10\nCena\t2027-03-01\t'
  const rows = documentDeadlines({ id: 'd', name: 'casa.xlsx', text: sheet, addedAt: 1 }, now)
  assert.deepEqual(
    rows.map(({ day, what }) => [day, what]),
    [
      ['2027-01-31', 'Bollo'],
      ['2027-02-10', 'Gas']
    ]
  )
})

test('the same day said twice is one, and the name is that of the paper', () => {
  const rows = documentDeadlines(
    {
      id: 'd',
      name: 'Auto/polizza_auto-2026.pdf',
      text: 'Scadenza 14/02/2027.\nLa polizza scade il 14 febbraio 2027.',
      addedAt: 1
    },
    now
  )
  assert.equal(rows.length, 1)
  assert.equal(rows[0].what, 'polizza auto 2026')
})

test('the reminder comes some days before, never in the past', () => {
  assert.equal(reminderDay('2027-02-14', 7, now), '2027-02-07')
  assert.equal(reminderDay('2026-12-24', 7, now), null)
  assert.equal(reminderDay('2026-12-22', 0, now), '2026-12-22')
  assert.equal(reminderDay('nonsense', 0, now), null)
})

import assert from 'node:assert/strict'
import { test } from 'node:test'
import { TESTI } from '../src/shared/lingue/index'
import { monthCloseRows, monthCloseText } from '../src/shared/monthClose'
import type { ProjectDocument } from '../src/shared/projectDocuments'

/** A document with the given text. */
const doc = (name: string, text: string): ProjectDocument => ({ id: name, name, text, addedAt: 1 })

const now = new Date(2026, 11, 16)

const documents = [
  doc('Polizza.pdf', '[pagina 1]\nPolizza casa. Premio annuo 480 euro, scadenza 15 dicembre 2026.'),
  doc('Affitto.docx', '[pagina 2]\nContratto di affitto. Canone 320 euro, scadenza 5 gennaio 2027.'),
  doc('Palestra.pdf', '[pagina 1]\nAbbonamento palestra. Rata 1240 euro, rinnovo 20 gennaio 2027.'),
  doc('Vecchia.pdf', '[pagina 1]\nVecchia polizza. Premio 100 euro, scadenza 1 marzo 2024.'),
  doc('Nota.txt', '[pagina 3]\nSolo un appunto: 30 giorni di preavviso, senza una data.')
]

test('the closing keeps this month and the next, with the sums the documents name', () => {
  const rows = monthCloseRows(documents, now, TESTI.it.automations.monthClose)
  const amounts = rows.map((row) => row.amount).join(' ')
  assert.match(amounts, /480 euro/)
  assert.match(amounts, /320 euro/)
  assert.match(amounts, /1240 euro/)
  assert.equal(amounts.includes('100 euro'), false)
  assert.ok(rows.some((row) => /dicembre 2026/.test(row.due)))
  assert.ok(rows.some((row) => /gennaio 2027/.test(row.due)))
  assert.equal(
    rows.some((row) => /marzo 2024/.test(row.due)),
    false
  )
  assert.deepEqual(
    rows.map((row) => row.document),
    ['Polizza.pdf', 'Affitto.docx', 'Palestra.pdf']
  )
})

test('the table names the document and the page, and invents no sum', () => {
  const text = monthCloseText(documents, now, TESTI.it.automations.monthClose)
  assert.match(text, /Chiusura del mese/)
  assert.match(text, /\| Premio annuo \| 480 euro \| 15 dicembre 2026 \| Polizza\.pdf \| 1 \|/)
  assert.match(text, /\| Canone \| 320 euro \| 5 gennaio 2027 \| Affitto\.docx \| 2 \|/)
  assert.match(text, /\| Rata \| 1240 euro \| 20 gennaio 2027 \| Palestra\.pdf \| 1 \|/)
  assert.equal(text.includes('100 euro'), false)
  assert.equal(text.includes('30'), false)
})

test('two dates in one sentence do not share a sum', () => {
  const rows = monthCloseRows(
    [doc('Due.pdf', '[pagina 1]\nScadenza 15 dicembre 2026 e 5 gennaio 2027, premio 480 euro.')],
    now,
    TESTI.it.automations.monthClose
  )
  assert.equal(rows.length, 2)
  assert.equal(
    rows.every((row) => row.amount === null),
    true
  )
})

test('no deadline this month or next says so, instead of an empty table', () => {
  const text = monthCloseText([doc('Vuoto.pdf', 'Niente da pagare.')], now, TESTI.it.automations.monthClose)
  assert.match(text, /non ci sono scadenze/)
  assert.equal(text.includes('| --- |'), false)
})

test('reads the dates of an Excel sheet, the first of the month and a short year', () => {
  const sheet = 'Foglio «Scadenze»\nVoce\tData\nAffitto\t2026-12-15\nLuce\t2026-12-15\nGas\t2027-01-09 08:30'
  const rows = monthCloseRows(
    [doc('Spese.xlsx', sheet), doc('Bollo.pdf', 'Pagamento entro il 1° gennaio 2027.\nRata del 20/12/26.')],
    now,
    TESTI.it.automations.monthClose
  )
  assert.deepEqual(
    rows.map((row) => row.due),
    ['2026-12-15', '2026-12-15', '20/12/26', '1° gennaio 2027', '2027-01-09']
  )
  assert.equal(rows[1].what, 'Luce')
})

test('a long sheet gives every line, and the table says how many rows it leaves out', () => {
  const lines = Array.from(
    { length: 200 },
    (_, at) => `Fornitore numero ${at}\t2026-12-${String((at % 28) + 1).padStart(2, '0')}`
  )
  const documents = [doc('Scadenze.xlsx', lines.join('\n'))]
  assert.equal(monthCloseRows(documents, now, TESTI.it.automations.monthClose).length, 200)
  const text = monthCloseText(documents, now, TESTI.it.automations.monthClose)
  assert.match(text, /Righe che non stanno nella tabella: 170, la prima con scadenza 2026-12-/)
})

test('a document that never talks about money or deadlines is left alone', () => {
  assert.deepEqual(
    monthCloseRows(
      [doc('Diario.txt', 'Il 15 dicembre 2026 siamo andati al lago.')],
      now,
      TESTI.it.automations.monthClose
    ),
    []
  )
})

test('the digits of a date are not money, and a symbol between two numbers leaves the sum out', () => {
  const sum = (text: string) =>
    monthCloseRows([doc('Scadenze.txt', text)], now, TESTI.it.automations.monthClose)[0]?.amount
  assert.equal(sum('15/12/2026 € 480'), '€ 480')
  assert.equal(sum('2026-12-15\t€ 480'), '€ 480')
  assert.equal(sum('15/12/2026 euro 480'), 'euro 480')
  assert.equal(sum('15 dicembre 2026 € 480'), '€ 480')
  assert.equal(sum('480.50 euro entro il 20/12/2026'), '480.50 euro')
  assert.equal(sum('€1,200 due on 20/12/2026'), '€1,200')
  assert.equal(sum('rata 3 € 480 entro il 20/12/2026'), null)
  assert.equal(sum('1 200 € entro il 20/12/2026'), null)
})

test('«scade», «da pagare entro» and a bill are deadlines too', () => {
  for (const text of ['La polizza scade il 31/12/2026.', 'Fattura, da pagare entro il 20/12/2026.'])
    assert.equal(monthCloseRows([doc('Foglio.pdf', text)], now, TESTI.it.automations.monthClose).length, 1, text)
})

test('the bare numbers of a money column in Excel are sums', () => {
  const sheet = doc('Spese.xlsx', 'Foglio «A»\nScadenza\tVoce\tImporto\n2026-12-20\tBolletta luce\t84.3')
  const [row] = monthCloseRows([sheet], now, TESTI.it.automations.monthClose)
  assert.equal(row.amount, '€ 84.30')
})

test('a row with a date and no number is not taken for a new header', () => {
  const text = 'Foglio «A»\nVoce\tImporto\tScadenza\nRata mutuo\t\t2026-12-15\nLuce\t84.3\t2026-12-20'
  const rows = monthCloseRows([doc('Spese.xlsx', text)], now, TESTI.it.automations.monthClose)
  assert.equal(rows.at(-1)?.amount, '€ 84.30')
})

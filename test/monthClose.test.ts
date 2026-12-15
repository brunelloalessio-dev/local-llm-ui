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
  const rows = monthCloseRows(documents, now, 'Scadenza')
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
    'Scadenza'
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

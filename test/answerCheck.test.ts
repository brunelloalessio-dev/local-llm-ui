import assert from 'node:assert/strict'
import { test } from 'node:test'
import { readUnchecked, unfoundFigures } from '../src/shared/answerCheck'

const policy = 'Premio annuo € 1.250,00, scadenza 15/03/2027. Franchigia 10%. Numero 48213. Massimale 150 000 euro.'

test('figures the document holds are not listed, however they are written', () => {
  const answer =
    'Il premio è di 1.250 euro e scade il 15 marzo 2027 (15 marzo). Franchigia del 10%, polizza 48213, massimale 150.000 €.'
  assert.deepEqual(unfoundFigures(answer, [policy]), [])
  assert.deepEqual(unfoundFigures('The premium is €1,250.00, due on March 15, 2027.', [policy]), [])
})

test('a sum and a date the document does not hold are listed as written', () => {
  assert.deepEqual(unfoundFigures('Paghi 1.350 € entro il 30 marzo 2027, franchigia 12%.', [policy]), [
    '30 marzo 2027',
    '1.350 €',
    '12%'
  ])
})

test('short counts, years, code, links and page numbers are not figures to check', () => {
  const answer = 'Nel 2026 ci sono 3 punti (pagina 4, p. 12): `code 999`, https://example.com/123456.'
  assert.deepEqual(unfoundFigures(answer, [policy]), [])
})

test('a list read back keeps only short lines', () => {
  assert.deepEqual(readUnchecked(['12 €', 3, '']), ['12 €'])
  assert.equal(readUnchecked('12'), undefined)
})

test('a CSV row, dashed dates, ranges and a sum next to a month are read as written', () => {
  const source = 'Rossi,1200,350\nCanone marzo 12,50 €, dal 15 al 20 marzo, entro il 15-03-2027.'
  const answer = 'Sono 1200 € e 350 €, il canone è 12,50 €, dal 15 marzo al 20 marzo, entro il 15/03/2027.'
  assert.deepEqual(unfoundFigures(answer, [source]), [])
})

test('times, numbered titles and telephone numbers are not figures', () => {
  const answer = '### 2.1 Franchigia\n3.2) Orari\nAlle 14.30 chiama il 333 123 4567.'
  assert.deepEqual(unfoundFigures(answer, ['Franchigia e orari.']), [])
  assert.deepEqual(unfoundFigures('1.250 € è il premio.', ['480 euro']), ['1.250 €'])
})

test('a sum or a gap of two numbers the document holds is not an invented figure', () => {
  const doc = ['Saldo di gennaio 950,5 euro. Saldo di febbraio 850,5 euro. Spese 120 euro.']
  assert.deepEqual(unfoundFigures('La differenza è di 100,0 euro.', doc), [])
  assert.deepEqual(unfoundFigures('In tutto 1.801,0 euro.', doc), [])
  // Not a sum nor a gap of any two numbers: still listed.
  assert.deepEqual(unfoundFigures('Il saldo è 777,7 euro.', doc), ['777,7 euro'])
})

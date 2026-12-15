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

// The comment under the month-end table must not bring amounts or dates the documents did not have.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { safeComment } from '../src/shared/monthCloseComment'

const TABLE = '| Voce | Scadenza | Importo |\n| Polizza auto | 15/01/2027 | 480,00 € |'

test('a comment without figures, or with ones the table holds, is kept', () => {
  assert.equal(safeComment('  Ricorda la polizza auto.  ', TABLE), 'Ricorda la polizza auto.')
  assert.equal(
    safeComment('La polizza da 480 € scade il 15/01/2027.', TABLE),
    'La polizza da 480 € scade il 15/01/2027.'
  )
})

test('a comment with a new amount or a new date is dropped', () => {
  assert.equal(safeComment('Metti da parte 1.250 € per le tasse.', TABLE), '')
  assert.equal(safeComment('Paga entro il 03/02/2027.', TABLE), '')
})

test('an empty comment stays empty', () => {
  assert.equal(safeComment('   ', TABLE), '')
})

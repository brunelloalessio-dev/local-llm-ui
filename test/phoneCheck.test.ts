// The phone check of controlla_formato (`shared/exact/phone.ts`), with libphonenumber-js.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { checkFormat } from '../src/shared/exact/formats'

test('an Italian mobile without prefix is valid, and comes back written the international way', () => {
  const answer = checkFormat('telefono', '333 123 4567')
  assert.equal(answer.valido, true)
  assert.equal(answer.internazionale, '+39 333 123 4567')
  assert.equal(answer.paese, 'IT')
  assert.equal(answer.tipo, 'cellulare')
})

test('a foreign number with its prefix, a landline, and a number that cannot be', () => {
  assert.equal(checkFormat('telefono', '+44 20 7946 0958').paese, 'GB')
  assert.equal(checkFormat('telefono', '02 1234 5678').tipo, 'fisso')
  assert.equal(checkFormat('telefono', '12').valido, false)
})

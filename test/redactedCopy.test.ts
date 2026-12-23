import assert from 'node:assert/strict'
import { test } from 'node:test'
import { redactedCopy } from '../src/shared/redactedCopy'

test('the copy covers each value once, lists them, and drops the page marks', () => {
  const { text, covered } = redactedCopy(
    '[pagina 1]\nRossi RSSMRA80A01H501U paga su IT60X0542811101000000123456.\nScrivi a mario@esempio.it o a mario@esempio.it, tel. 333 123 4567.'
  )
  assert.doesNotMatch(text, /pagina|RSSMRA|IT60|mario@|4567/)
  assert.match(text, /^Rossi \[CF_1\] paga su \[IBAN_1\]\./)
  assert.deepEqual(
    covered.map(({ kind, value }) => [kind, value]),
    [
      ['CF', 'RSSMRA80A01H501U'],
      ['IBAN', 'IT60X0542811101000000123456'],
      ['EMAIL', 'mario@esempio.it'],
      ['TEL', '333 123 4567']
    ]
  )
})

test('a text with nothing to cover stays as it is', () => {
  assert.deepEqual(redactedCopy('Il canone è di 750 euro.'), { text: 'Il canone è di 750 euro.', covered: [] })
})

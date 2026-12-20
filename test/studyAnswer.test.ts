import assert from 'node:assert/strict'
import { test } from 'node:test'
import { STUDY_MISSING_MAX } from '../src/shared/limits'
import { missingPoints } from '../src/shared/studyAnswer'

test('the words of the card the written answer does not say are listed in order', () => {
  assert.deepEqual(
    missingPoints('La pace di Westfalia, firmata nel 1648, chiuse la guerra dei Trent’anni.', 'Westfalia, guerra'),
    ['pace', 'firmata', '1648', 'chiuse', 'Trent', 'anni']
  )
})

test('plural, case and accents do not count as missing, and empty words are never listed', () => {
  assert.deepEqual(missingPoints('Le città portuali crescono', 'CITTA PORTUALE, cresce'), [])
  assert.deepEqual(missingPoints('Questo è stato fatto anche così', ''), ['fatto', 'così'])
})

test('a long answer lists at most a few missing words, and an empty card none', () => {
  const card = 'alfa bravo charlie delta echo foxtrot golf hotel india juliet'
  assert.equal(missingPoints(card, '').length, STUDY_MISSING_MAX)
  assert.deepEqual(missingPoints('', 'qualcosa'), [])
})

test('the words of the question are not missing: it already said them', () => {
  assert.deepEqual(
    missingPoints(
      'La polizza copre i danni all’abitazione e al contenuto.',
      'i danni alla casa',
      'Cosa copre la polizza Casa Serena?'
    ),
    ['abitazione', 'contenuto']
  )
})

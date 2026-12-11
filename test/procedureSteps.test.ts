import assert from 'node:assert/strict'
import { test } from 'node:test'
import { procedureSteps } from '../src/shared/procedureSteps'

test('numbered lines become steps, the intro is left out', () => {
  assert.deepEqual(procedureSteps('# Chiusura\n\n1. Leggi\n2) Scrivi\n3 - Controlla'), ['Leggi', 'Scrivi', 'Controlla'])
})

test('a line that is not numbered goes to the step above', () => {
  assert.deepEqual(procedureSteps('1. Leggi il file\n   con attenzione\n2. Scrivi'), [
    'Leggi il file con attenzione',
    'Scrivi'
  ])
})

test('numbers inside a code block are not steps', () => {
  assert.equal(procedureSteps('1. Lancia\n```\n2. non un passo\n```'), null)
})

test('a single step or none is not a plan', () => {
  assert.equal(procedureSteps('1. Solo uno'), null)
  assert.equal(procedureSteps('Rispondi con calma e in breve.'), null)
})

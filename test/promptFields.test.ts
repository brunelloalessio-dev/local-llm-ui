import assert from 'node:assert/strict'
import { test } from 'node:test'
import { PROMPT_FIELDS_MAX, PROMPT_FIELD_VALUE_MAX } from '../src/shared/limits'
import { fieldsComplete, fieldsMessage, fillFields, promptFields } from '../src/shared/promptFields'

test('the blanks of a text are found once each, in order, and code is not a blank', () => {
  assert.deepEqual(promptFields('Scrivi a {cliente} per {mese}; ricorda {cliente}.'), ['cliente', 'mese'])
  assert.deepEqual(promptFields('{nome del cliente} e {data_consegna}'), ['nome del cliente', 'data_consegna'])
  assert.deepEqual(promptFields('const a = {"x": 1}; `${totale}` {{doppie}} { spazio } {1anno}'), [])
  const many = Array.from({ length: 12 }, (_, index) => `{campo${index}}`).join(' ')
  assert.equal(promptFields(many).length, PROMPT_FIELDS_MAX)
})

test('filling replaces every blank with its value, and a missing value leaves the blank', () => {
  assert.equal(
    fillFields('Ciao {nome}, ci vediamo {quando}. {nome}!', { nome: ' Anna ', quando: 'lunedì' }),
    'Ciao Anna, ci vediamo lunedì. Anna!'
  )
  assert.equal(fillFields('Ciao {nome}', {}), 'Ciao {nome}')
  assert.equal(fillFields('{x}', { x: 'y'.repeat(900) }).length, PROMPT_FIELD_VALUE_MAX)
})

test('the form is complete only when every blank has some text', () => {
  assert.equal(fieldsComplete(['a', 'b'], { a: 'uno', b: '  ' }), false)
  assert.equal(fieldsComplete(['a', 'b'], { a: 'uno', b: 'due' }), true)
  assert.equal(fieldsComplete([], {}), true)
})

test('a procedure gets its values as one line each', () => {
  assert.equal(
    fieldsMessage(['cliente', 'mese'], { cliente: 'Rossi', mese: 'novembre\n2026' }),
    '{cliente}: Rossi\n{mese}: novembre 2026'
  )
})

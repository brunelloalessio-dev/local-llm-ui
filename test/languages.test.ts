// Checks which language the interface uses (`shared/lingue/`).
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { linguaDa, linguaValida, LINGUE } from '../src/shared/lingue/index'
import { receivedSettings } from '../src/shared/requests'

test('by default the device’s language is followed', () => {
  assert.equal(linguaDa('auto', 'it-IT'), 'it')
  assert.equal(linguaDa(undefined, 'en-US'), 'en')
  // Whoever does not have their own language reads English.
  assert.equal(linguaDa('auto', 'de-DE'), 'en')
})

test('a chosen language holds on every device', () => {
  assert.equal(linguaDa('it', 'en-US'), 'it')
  assert.equal(linguaDa('en', 'it-IT'), 'en')
})

test('from the network only a language that exists gets in', () => {
  for (const language of ['auto', ...LINGUE]) assert.equal(linguaValida(language), true)
  for (const other of ['de', '', 'toString', 3, null]) assert.equal(linguaValida(other), false)
  assert.deepEqual(receivedSettings({ lingua: 'en' }), { lingua: 'en' })
  assert.deepEqual(receivedSettings({ lingua: 'klingon' }), {})
})

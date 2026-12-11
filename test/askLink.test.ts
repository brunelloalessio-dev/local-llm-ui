import assert from 'node:assert/strict'
import { test } from 'node:test'
import { askFromAddress } from '../src/shared/askLink'
import { ASK_TEXT_MAX } from '../src/shared/limits'

test('the question is read from the address, in Italian or English', () => {
  assert.equal(askFromAddress('fioca://chiedi?testo=Ciao%20mondo'), 'Ciao mondo')
  assert.equal(askFromAddress('fioca://ask?text=Hello'), 'Hello')
})

test('other addresses, other actions and empty questions are refused', () => {
  assert.equal(askFromAddress('https://chiedi?testo=x'), null)
  assert.equal(askFromAddress('fioca://impostazioni?testo=x'), null)
  assert.equal(askFromAddress('fioca://chiedi?testo=%20%20'), null)
  assert.equal(askFromAddress('fioca://chiedi'), null)
  assert.equal(askFromAddress(42), null)
  assert.equal(askFromAddress('non un indirizzo'), null)
})

test('a very long question is cut', () => {
  assert.equal(askFromAddress(`fioca://chiedi?testo=${'a'.repeat(ASK_TEXT_MAX + 50)}`)?.length, ASK_TEXT_MAX)
})

test('the address of the small window is told apart', async () => {
  const { isQuickAddress } = await import('../src/shared/askLink')
  assert.equal(isQuickAddress('fioca://rapida'), true)
  assert.equal(isQuickAddress('fioca://chiedi?testo=x'), false)
  assert.equal(isQuickAddress('https://rapida'), false)
})

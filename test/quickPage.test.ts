import assert from 'node:assert/strict'
import { test } from 'node:test'
import { offeredCopy, quickMessage } from '../src/shared/quickPage'

test('the copied text is offered trimmed, never what a password manager marks', () => {
  assert.equal(offeredCopy('  Gentile cliente  ', false), 'Gentile cliente')
  assert.equal(offeredCopy('hunter2', true), '')
  assert.equal(offeredCopy(' \n ', false), '')
})

test('the button puts its instruction before the text', () => {
  assert.equal(quickMessage('ask', 'Ciao'), 'Ciao')
  assert.match(quickMessage('summarize', 'Ciao'), /^Riassumi.*\n\nCiao$/s)
})

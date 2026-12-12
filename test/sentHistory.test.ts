// Checks the walk back through the messages sent: order, repeats and the way back to the draft.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { sentTexts, stepHistory } from '../src/shared/sentHistory'

const chat = [
  { role: 'user', content: 'uno' },
  { role: 'assistant', content: 'ok' },
  { role: 'user', content: 'due' },
  { role: 'user', content: 'due' },
  { role: 'user', content: '  ' },
  { role: 'user', content: 'tre' }
]

test('sent texts come newest first, without empty ones or repeats in a row', () => {
  assert.deepEqual(sentTexts(chat), ['tre', 'due', 'uno'])
})

test('up goes back and stops at the oldest; down returns to the draft', () => {
  const sent = sentTexts(chat)
  let step = stepHistory(sent, -1, 'up')
  assert.deepEqual(step, { position: 0, text: 'tre' })
  step = stepHistory(sent, step.position, 'up')
  step = stepHistory(sent, step.position, 'up')
  step = stepHistory(sent, step.position, 'up')
  assert.deepEqual(step, { position: 2, text: 'uno' })
  step = stepHistory(sent, 0, 'down')
  assert.deepEqual(step, { position: -1, text: null })
  assert.deepEqual(stepHistory(sent, -1, 'down'), { position: -1, text: null })
})

test('with nothing sent, nothing moves', () => {
  assert.deepEqual(stepHistory([], -1, 'up'), { position: -1, text: null })
})

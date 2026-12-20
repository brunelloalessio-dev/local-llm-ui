import assert from 'node:assert/strict'
import { test } from 'node:test'
import type { UiMessage } from '../src/shared/messageTypes'
import { lastAnswer, micLevel, speakingLevel } from '../src/shared/voiceTalk'

const user: UiMessage = { id: 'u', role: 'user', content: 'Ciao' }
const answer: UiMessage = { id: 'a', role: 'assistant', content: 'Eccomi' }

test('the answer to read is the new last message of the model', () => {
  assert.equal(lastAnswer([user, answer], 0)?.id, 'a')
  assert.equal(lastAnswer([user], 0), null)
  // Nothing was written after the sent message: the old answer is not read again.
  assert.equal(lastAnswer([user, answer], 2), null)
  assert.equal(lastAnswer([user, { ...answer, content: '  ' }], 0), null)
  assert.equal(lastAnswer([], 0), null)
})

test('the speaking level stays between 0 and 1 and moves', () => {
  const levels = Array.from({ length: 200 }, (_, i) => speakingLevel(i / 10))
  assert.ok(levels.every((level) => level >= 0 && level <= 1))
  assert.ok(Math.max(...levels) - Math.min(...levels) > 0.3)
})

test('the microphone level is 0 for silence and grows with the signal', () => {
  assert.equal(micLevel([]), 0)
  assert.equal(micLevel(new Uint8Array(64).fill(128)), 0)
  assert.ok(micLevel(Uint8Array.from({ length: 64 }, (_, i) => (i % 2 ? 200 : 56))) > 0.5)
})

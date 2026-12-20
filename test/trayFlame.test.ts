import assert from 'node:assert/strict'
import { test } from 'node:test'
import type { ChatEvent } from '../src/shared/chatEvent'
import { shortenFlame, trackWriting } from '../src/shared/trayFlame'

/** A 2-pixel-wide icon of 5 rows: rows 1 to 3 are drawn. */
function icon(): Uint8Array {
  const bitmap = new Uint8Array(2 * 5 * 4)
  for (let y = 1; y <= 3; y += 1) for (let x = 0; x < 2; x += 1) bitmap[(y * 2 + x) * 4 + 3] = 255
  return bitmap
}

test('the flame loses its top drawn rows and nothing else', () => {
  const out = shortenFlame(icon(), 2, 2)
  const alphaOf = (y: number) => out[y * 2 * 4 + 3]
  assert.deepEqual([0, 1, 2, 3, 4].map(alphaOf), [0, 0, 0, 255, 0])
})

test('zero rows gives the same icon, and the original is kept', () => {
  const original = icon()
  assert.deepEqual(shortenFlame(original, 2, 0), original)
  shortenFlame(original, 2, 3)
  assert.equal(original[1 * 2 * 4 + 3], 255)
})

test('an answer in progress is tracked from start to end', () => {
  const writing = new Set<string>()
  const chat = { id: 'a' } as never
  assert.equal(trackWriting(writing, { type: 'inizio', conversation: chat, messageId: 'm' } as ChatEvent), true)
  assert.equal(trackWriting(writing, { type: 'inizio', conversation: chat, messageId: 'm' } as ChatEvent), false)
  assert.equal(trackWriting(writing, { type: 'token', conversationId: 'a', messageId: 'm', delta: 'x' }), false)
  assert.equal(trackWriting(writing, { type: 'done', conversation: chat } as ChatEvent), true)
  assert.equal(writing.size, 0)
})

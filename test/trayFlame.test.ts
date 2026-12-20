import assert from 'node:assert/strict'
import { test } from 'node:test'
import type { ChatEvent } from '../src/shared/chatEvent'
import { shortenFlame, trackWriting } from '../src/shared/trayFlame'

/** A 4-pixel-wide icon of 8 rows: a flame (rows 1 to 4, 2 then 4 then 4 then 2 wide), a wick (row 5), a candle (6 and 7). */
function icon(): Uint8Array {
  const widths = [0, 2, 4, 4, 2, 1, 4, 4]
  const bitmap = new Uint8Array(4 * 8 * 4)
  widths.forEach((wide, y) => {
    for (let x = 0; x < wide; x += 1) bitmap[(y * 4 + x) * 4 + 3] = 255
  })
  return bitmap
}

/** @returns how many pixels of each row are drawn */
const widths = (bitmap: Uint8Array) =>
  Array.from({ length: 8 }, (_, y) => [0, 1, 2, 3].filter((x) => bitmap[(y * 4 + x) * 4 + 3] > 0).length)

test('the flame is squeezed onto its wick: tip and base stay, wick and candle are not touched', () => {
  assert.deepEqual(widths(shortenFlame(icon(), 4, 2)), [0, 0, 0, 2, 2, 1, 4, 4])
})

test('the flame never goes out, however many rows are asked', () => {
  assert.deepEqual(widths(shortenFlame(icon(), 4, 10)), [0, 0, 0, 0, 4, 1, 4, 4])
})

test('zero rows gives the same icon, and the original is kept', () => {
  const original = icon()
  assert.deepEqual(shortenFlame(original, 4, 0), original)
  shortenFlame(original, 4, 3)
  assert.deepEqual(widths(original), [0, 2, 4, 4, 2, 1, 4, 4])
})

test('an empty icon stays empty', () => {
  assert.deepEqual(shortenFlame(new Uint8Array(16), 2, 2), new Uint8Array(16))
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

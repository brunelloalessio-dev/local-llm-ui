import assert from 'node:assert/strict'
import { test } from 'node:test'
import { parseVisionPages } from '../src/shared/visionText'

test('reads one text per picture', () => {
  assert.deepEqual(parseVisionPages('{"pages":["uno","due"]}', 2), ['uno', 'due'])
})

test('refuses an answer that does not fit what was asked', () => {
  assert.equal(parseVisionPages('{"pages":["uno"]}', 2), null)
  assert.equal(parseVisionPages('{"error":"bad-args"}', 1), null)
  assert.equal(parseVisionPages('not json', 1), null)
  assert.equal(parseVisionPages('', 1), null)
})

test('a page that is not text becomes empty, and a long one is cut', () => {
  const out = parseVisionPages(JSON.stringify({ pages: [42, 'x'.repeat(70_000)] }), 2)
  assert.equal(out?.[0], '')
  assert.equal(out?.[1].length, 60_000)
})

// «Why does it not answer?» names the first thing that is wrong.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { whyNoReply } from '../src/shared/whyNoReply'

const base = { online: true, models: ['a', 'b'], loaded: [] as string[], sizes: { a: 10, b: 50 }, available: 20 }

test('off, missing, too big for the free memory, and fine', () => {
  assert.equal(whyNoReply({ ...base, online: false }, 'a'), 'closed')
  assert.equal(whyNoReply(base, 'z'), 'missing')
  assert.equal(whyNoReply(base, 'b'), 'tight')
  assert.equal(whyNoReply({ ...base, loaded: ['b'] }, 'b'), 'ok')
  assert.equal(whyNoReply(base, 'a'), 'ok')
  assert.equal(whyNoReply({ ...base, remoti: ['z'] }, 'z'), 'ok')
  assert.equal(whyNoReply({ ...base, available: undefined }, 'b'), 'ok')
})

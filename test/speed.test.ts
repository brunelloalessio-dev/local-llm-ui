import assert from 'node:assert/strict'
import { test } from 'node:test'
import { cleanSpeed, speedOf } from '../src/shared/speed'

test('the speed is in words, and a quick load is not mentioned', () => {
  assert.deepEqual(speedOf(400, 20_000, 8_000), { perSecond: 15, loadSeconds: 8 })
  assert.deepEqual(speedOf(400, 20_000, 300), { perSecond: 15, loadSeconds: 0 })
  assert.deepEqual(speedOf(1, 5_000), { perSecond: 1, loadSeconds: 0 })
})

test('no timing from the server means no speed', () => {
  assert.equal(speedOf(0, 1000), undefined)
  assert.equal(speedOf(10, 0), undefined)
  assert.equal(speedOf(Number.NaN, 1000), undefined)
})

test('a stored speed with odd numbers is cleaned or dropped', () => {
  assert.deepEqual(cleanSpeed({ perSecond: 12.4, loadSeconds: 2.6 }), { perSecond: 12, loadSeconds: 3 })
  assert.equal(cleanSpeed({ perSecond: -3 }), undefined)
  assert.equal(cleanSpeed('fast'), undefined)
})

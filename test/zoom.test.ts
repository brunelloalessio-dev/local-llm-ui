// Checks how the viewer zooms and drags (`shared/zoom.ts`).
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { FITTED, panBy, ZOOM_MAX, zoomAt } from '../src/shared/zoom'

test('the point under the fingers stays put', () => {
  assert.deepEqual(zoomAt(FITTED, 2, { x: 10, y: -5 }), { scale: 2, x: -10, y: 5 })
})

test('zoom stays between fitted and the maximum, and fitted is centred', () => {
  assert.equal(zoomAt(FITTED, 100, { x: 0, y: 0 }).scale, ZOOM_MAX)
  assert.deepEqual(zoomAt({ scale: 2, x: 30, y: 30 }, 0.1, { x: 0, y: 0 }), FITTED)
})

test('a fitted picture does not move, a zoomed one stops at its edge', () => {
  const stage = { width: 100, height: 200 }
  assert.deepEqual(panBy(FITTED, { x: 50, y: 50 }, stage), FITTED)
  assert.deepEqual(panBy({ scale: 2, x: 0, y: 0 }, { x: 500, y: -500 }, stage), { scale: 2, x: 50, y: -100 })
})

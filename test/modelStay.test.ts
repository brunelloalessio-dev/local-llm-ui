// How long Ollama keeps the model loaded. The choice must not change num_ctx.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { clampSettings, defaultSettings } from '../src/main/storage/settings'
import { isModelStay, ollamaKeepAlive } from '../src/shared/modelStay'
import { receivedSettings } from '../src/shared/requests'
import type { Settings } from '../src/shared/types'

test('30 minutes stays the default, and only the three choices are kept', () => {
  assert.equal(isModelStay('5m'), true)
  assert.equal(isModelStay('30m'), true)
  assert.equal(isModelStay('forever'), true)
  assert.equal(isModelStay('2m'), false)
  assert.equal(defaultSettings().modelStay, '30m')
  assert.equal(clampSettings(undefined).modelStay, '30m')
  assert.equal(clampSettings({ modelStay: 'forever' }).modelStay, 'forever')
  assert.equal(clampSettings({ modelStay: '2m' } as unknown as Partial<Settings>).modelStay, '30m')
  assert.deepEqual(receivedSettings({ modelStay: '5m' }), { modelStay: '5m' })
  assert.deepEqual(receivedSettings({ modelStay: '2m' }), {})
})

test('keep_alive follows the choice, and an odd value stays at 30 minutes', () => {
  assert.equal(ollamaKeepAlive('5m'), '5m')
  assert.equal(ollamaKeepAlive('30m'), '30m')
  assert.equal(ollamaKeepAlive('forever'), -1)
  assert.equal(ollamaKeepAlive(undefined), '30m')
  assert.equal(ollamaKeepAlive('0'), '30m')
})

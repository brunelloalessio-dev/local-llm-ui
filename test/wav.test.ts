// Checks how a recording from the microphone becomes a WAV file.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { Downsampler, encodeWav } from '../src/shared/wav'

test('lowering the rate by three gives a third of the samples, also across blocks', () => {
  const down = new Downsampler(48_000, 16_000)
  const first = down.push(new Float32Array(100).fill(0.5))
  const second = down.push(new Float32Array(98).fill(0.5))
  assert.equal(first.length + second.length, 66)
  assert.ok([...first, ...second].every((sample) => Math.abs(sample - 16384) <= 1))
})

test('loud sound is held at the ends of the range', () => {
  const out = new Downsampler(16_000, 16_000).push(Float32Array.from([2, -2, 1, -1]))
  assert.deepEqual([...out], [32767, -32768, 32767, -32768])
})

test('the WAV file has the header of 16 kHz mono 16-bit and the samples after it', () => {
  const bytes = encodeWav([Int16Array.from([1, -2]), Int16Array.from([3])], 16_000)
  const view = new DataView(bytes.buffer)
  const text = (at: number) => String.fromCharCode(...bytes.subarray(at, at + 4))
  assert.equal(text(0), 'RIFF')
  assert.equal(text(8), 'WAVE')
  assert.equal(view.getUint32(24, true), 16_000)
  assert.equal(view.getUint16(22, true), 1)
  assert.equal(view.getUint16(34, true), 16)
  assert.equal(view.getUint32(40, true), 6)
  assert.equal(bytes.length, 50)
  assert.deepEqual([view.getInt16(44, true), view.getInt16(46, true), view.getInt16(48, true)], [1, -2, 3])
})

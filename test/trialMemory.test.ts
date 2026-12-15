// Checks the memory of «Try» on this computer (`settings/trialMemory.ts`): one outcome per model, the
// last one, and nothing broken read back.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { readTrials, saveTrial } from '../src/renderer/src/components/settings/trialMemory'

/**
 * A storage in memory, like the window's.
 *
 * @returns the stand-in
 */
function store() {
  const items = new Map<string, string>()
  return {
    getItem: (key: string) => items.get(key) ?? null,
    setItem: (key: string, value: string) => void items.set(key, value)
  }
}

const outcome = { right: 9, acceptable: 1, wrong: 0, total: 10, seconds: 4.2 }

test('the last trial of each model is kept with its day', () => {
  const kept = store()
  saveTrial('gemma4', outcome, 1000, kept)
  saveTrial('qwen3.5', { ...outcome, right: 6 }, 2000, kept)
  saveTrial('gemma4', { ...outcome, right: 8 }, 3000, kept)
  const trials = readTrials(kept)
  assert.deepEqual(Object.keys(trials).sort(), ['gemma4', 'qwen3.5'])
  assert.equal(trials.gemma4.right, 8)
  assert.equal(trials.gemma4.at, 3000)
})

test('what cannot be read back is left out', () => {
  const kept = store()
  kept.setItem('lume-prove-modelli', JSON.stringify({ a: { ...outcome, at: 1 }, b: { right: 'nove' }, c: null }))
  assert.deepEqual(Object.keys(readTrials(kept)), ['a'])
  kept.setItem('lume-prove-modelli', 'non json')
  assert.deepEqual(readTrials(kept), {})
})

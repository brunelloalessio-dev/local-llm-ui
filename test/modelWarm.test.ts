// Checks when writing a message starts loading the model (`shared/modelWarm.ts`), and that the
// screen asks once per model (`renderer/src/app/modelWarming.ts`).
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { worthWarming } from '../src/shared/modelWarm'
import { forgetWarming, startWarming } from '../src/renderer/src/app/modelWarming'

const ready = { online: true, models: ['gemma4:26b'], loaded: [] as string[], gestisceMemoria: true }

test('only an installed model of a server that keeps models, not loaded and not in the cloud', () => {
  assert.ok(worthWarming(ready, 'gemma4:26b'))
  assert.ok(!worthWarming({ ...ready, loaded: ['gemma4:26b'] }, 'gemma4:26b'))
  assert.ok(!worthWarming({ ...ready, online: false }, 'gemma4:26b'))
  assert.ok(!worthWarming({ ...ready, gestisceMemoria: false }, 'gemma4:26b'))
  assert.ok(!worthWarming(ready, 'qwen3.5:9b'))
  assert.ok(!worthWarming({ ...ready, models: ['gpt-oss:120b-cloud'] }, 'gpt-oss:120b-cloud'))
  assert.ok(!worthWarming(null, 'gemma4:26b'))
})

test('the screen asks once per model, and again only after a failed load or an unload', async () => {
  const calls: string[] = []
  let answer = { loaded: false }
  const load = async (model: string) => {
    calls.push(model)
    return answer
  }
  startWarming('a', load)
  startWarming('a', load)
  assert.deepEqual(calls, ['a'])
  await new Promise((resolve) => setTimeout(resolve, 0))
  // It did not load: writing may ask again.
  answer = { loaded: true }
  startWarming('a', load)
  await new Promise((resolve) => setTimeout(resolve, 0))
  startWarming('a', load)
  assert.deepEqual(calls, ['a', 'a'])
  forgetWarming('a')
  startWarming('a', load)
  assert.deepEqual(calls, ['a', 'a', 'a'])
})

import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import type { AddressInfo } from 'node:net'
import { test } from 'node:test'
import { memoryUse, smallerModel } from '../src/shared/modelFallback'
import { memoryLabel } from '../src/shared/health'
import { ollamaStatus } from '../src/main/ollama'
import { defaultSettings } from '../src/main/store'
import type { OllamaStatus } from '../src/shared/types'

const GB = 1e9
const status: OllamaStatus = {
  online: true,
  models: ['gemma4:26b', 'qwen2.5-coder:14b', 'qwen3.5:9b', 'gemma4:e2b', 'cloud:120b'],
  loaded: [],
  remoti: ['cloud:120b'],
  gestisceMemoria: true,
  sizes: { 'gemma4:26b': 15.6 * GB, 'qwen2.5-coder:14b': 9 * GB, 'qwen3.5:9b': 8.9 * GB, 'gemma4:e2b': 4.3 * GB },
  inMemory: 15.1 * GB,
  memory: 24 * 1024 ** 3
}

test('the largest smaller model is offered, and a coding one only in a coding chat', () => {
  assert.equal(smallerModel(status, 'gemma4:26b', false), 'qwen3.5:9b')
  assert.equal(smallerModel(status, 'gemma4:26b', true), 'qwen2.5-coder:14b')
  assert.equal(smallerModel(status, 'qwen3.5:9b', false), 'gemma4:e2b')
})

test('a smaller model already in memory comes first: no wait to load it', () => {
  assert.equal(smallerModel({ ...status, loaded: ['gemma4:e2b'] }, 'gemma4:26b', false), 'gemma4:e2b')
})

test('nothing to offer for the smallest model, a cloud one, an OpenAI server or unknown sizes', () => {
  assert.equal(smallerModel(status, 'gemma4:e2b', false), null)
  assert.equal(smallerModel(status, 'cloud:120b', false), null)
  assert.equal(smallerModel({ ...status, gestisceMemoria: false }, 'gemma4:26b', false), null)
  assert.equal(smallerModel({ ...status, sizes: undefined }, 'gemma4:26b', false), null)
  assert.equal(smallerModel(null, 'gemma4:26b', false), null)
  // Almost the same size would fail the same way.
  assert.equal(
    smallerModel({ ...status, sizes: { ...status.sizes, 'qwen3.5:9b': 15 * GB } }, 'gemma4:26b', false),
    'gemma4:e2b'
  )
})

test('the memory in use is known only from Ollama', () => {
  assert.deepEqual(memoryUse(status), { used: 15.1 * GB, total: 24 * GB })
  assert.equal(memoryUse({ ...status, memory: undefined }), null)
  assert.equal(memoryUse({ ...status, online: false }), null)
  assert.equal(memoryLabel({ used: 15.1 * GB, total: 24 * GB }), '15,1 GB / 24 GB')
})

test('the status of Ollama carries the sizes, the memory in use and the computer’s', async () => {
  const fake = createServer((req, res) => {
    const body =
      req.url === '/api/tags'
        ? {
            models: [
              { name: 'a:1', size: 5 },
              { name: 'embeddinggemma:latest', size: 1 },
              { name: 'c', remote_model: 'x' }
            ]
          }
        : { models: [{ name: 'a:1', model: 'a:1', size: 7 }] }
    res.end(JSON.stringify(body))
  })
  await new Promise<void>((ready) => fake.listen(0, '127.0.0.1', ready))
  try {
    const url = `http://127.0.0.1:${(fake.address() as AddressInfo).port}`
    const read = await ollamaStatus({ ...defaultSettings(), ollamaUrl: url })
    assert.deepEqual(read.sizes, { 'a:1': 5, 'embeddinggemma:latest': 1 })
    assert.equal(read.inMemory, 7)
    assert.ok((read.memory ?? 0) > 0)
    assert.deepEqual(read.models, ['a:1', 'c'])
  } finally {
    fake.close()
  }
})

test('with photos, a smaller model that sees them comes first; without one, the usual choice', () => {
  const seeing = { ...status, seeing: ['gemma4:e2b'] }
  assert.equal(smallerModel(seeing, 'gemma4:26b', false, 'photo'), 'gemma4:e2b')
  assert.equal(smallerModel(seeing, 'gemma4:26b', false, null), 'qwen3.5:9b')
  assert.equal(smallerModel({ ...status, seeing: [] }, 'gemma4:26b', false, 'photo'), 'qwen3.5:9b')
})

test('a model that kept failing on the same kind is left out, and for the web one that calls tools comes first', () => {
  const weak: OllamaStatus = { ...status, weakAt: { document: ['qwen3.5:9b'] } }
  assert.equal(smallerModel(weak, 'gemma4:26b', false, 'document'), 'gemma4:e2b')
  // Another kind is not touched by those numbers.
  assert.equal(smallerModel(weak, 'gemma4:26b', false, 'photo'), 'qwen3.5:9b')
  assert.equal(smallerModel({ ...status, tooling: ['gemma4:e2b'] }, 'gemma4:26b', false, 'web'), 'gemma4:e2b')
  assert.equal(smallerModel({ ...status, tooling: [] }, 'gemma4:26b', false, 'web'), 'qwen3.5:9b')
})

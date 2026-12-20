// What the search of Hugging Face brings back is checked before it is shown.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { readHubResults } from '../src/shared/huggingFace'

test('a GGUF repository becomes a model Ollama can download, with a size guessed from its parameters', () => {
  const [model] = readHubResults([{ id: 'Qwen/Qwen3-8B-GGUF', tags: ['gguf', 'x'], gguf: { total: 8e9 } }])
  assert.deepEqual(model, { name: 'hf.co/Qwen/Qwen3-8B-GGUF', bytes: 4.8e9 })
})

test('without a parameter count the size comes from the name, or is unknown', () => {
  const found = readHubResults([
    { id: 'a/model-3b-GGUF', tags: ['gguf'] },
    { id: 'a/mystery-GGUF', tags: ['gguf'] }
  ])
  assert.equal(found[0].bytes, 1.8e9)
  assert.equal(found[1].bytes, null)
})

test('entries that are not GGUF, have a bad name or are not objects are dropped', () => {
  const found = readHubResults([
    null,
    'x',
    { id: 'a/b', tags: ['safetensors'] },
    { id: 'a/b c', tags: ['gguf'] },
    { id: 7, tags: ['gguf'] },
    { id: 'ok/model', tags: ['gguf'] }
  ])
  assert.deepEqual(
    found.map((model) => model.name),
    ['hf.co/ok/model']
  )
})

test('anything that is not a list gives an empty list, and no more than eight are kept', () => {
  assert.deepEqual(readHubResults({ error: 'x' }), [])
  const many = Array.from({ length: 20 }, (_, index) => ({ id: `o/m${index}`, tags: ['gguf'] }))
  assert.equal(readHubResults(many).length, 8)
})

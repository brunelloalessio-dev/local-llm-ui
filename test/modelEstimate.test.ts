// The size guessed from a model name typed in the download sheet.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { estimatedBytes } from '../src/shared/modelSize'

test('the size in the name gives about 0.6 GB for each billion', () => {
  assert.equal(estimatedBytes('qwen3:8b'), 4.8e9)
  assert.equal(estimatedBytes('llama3.2:3b'), 1.8e9)
  assert.equal(estimatedBytes('gemma4:26b'), 15.6e9)
  assert.equal(estimatedBytes('gemma3:270m'), 162e6)
  assert.equal(estimatedBytes('hf.co/org/model-7b-instruct'), 4.2e9)
})

test('with a second number for the active parameters, the whole model counts', () => {
  assert.equal(estimatedBytes('gemma4:26b-a4b-it-qat'), 15.6e9)
})

test('a name without a size, or with a version number only, gives nothing', () => {
  assert.equal(estimatedBytes('llama3.2'), null)
  assert.equal(estimatedBytes('qwen3.5:latest'), null)
  assert.equal(estimatedBytes(''), null)
  assert.equal(estimatedBytes('mistral:q4_K_M'), null)
})

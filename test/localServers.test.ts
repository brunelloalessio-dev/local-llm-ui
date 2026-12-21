import test from 'node:test'
import assert from 'node:assert/strict'
import { modelAfterSwitch, modelNames } from '../src/shared/localServers'

test('modelNames reads the ids of a model list', () => {
  assert.deepEqual(modelNames({ data: [{ id: 'a' }, { id: 'b' }] }), ['a', 'b'])
})

test('modelNames leaves out the search models LM Studio and Jan always list', () => {
  const ids = ['text-embedding-nomic-embed-text-v1.5', 'qwen3-4b', 'sentence-transformer-mini']
  const listed = ids.map((id) => ({ id }))
  assert.deepEqual(modelNames({ data: listed }), ['qwen3-4b'])
})

test('modelNames ignores anything that is not a model list', () => {
  assert.deepEqual(modelNames(null), [])
  assert.deepEqual(modelNames({ data: 'x' }), [])
  assert.deepEqual(modelNames({ data: [{ id: 3 }, {}, null, { id: '' }] }), [])
})

test('modelAfterSwitch keeps a model the server has, else takes the first', () => {
  assert.equal(modelAfterSwitch('a', ['b', 'a']), 'a')
  assert.equal(modelAfterSwitch('gemma4:12b', ['qwen3', 'x']), 'qwen3')
  assert.equal(modelAfterSwitch('gemma4:12b', []), 'gemma4:12b')
})

import { formatSize } from '../src/shared/modelSize'

test('formatSize writes GB with the decimal of the language and MB below one GB', () => {
  assert.equal(formatSize(8_100_000_000, ','), '8,1 GB')
  assert.equal(formatSize(2_940_000_000, '.'), '2.9 GB')
  assert.equal(formatSize(640_000_000, ','), '640 MB')
  assert.equal(formatSize(10, ','), '1 MB')
})

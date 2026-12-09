import test from 'node:test'
import assert from 'node:assert/strict'
import { modelAfterSwitch, modelNames } from '../src/shared/localServers'

test('modelNames reads the ids of a model list', () => {
  assert.deepEqual(modelNames({ data: [{ id: 'a' }, { id: 'b' }] }), ['a', 'b'])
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

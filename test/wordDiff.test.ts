// The words that changed inside a replaced row of the comparison.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { changedWords, wordParts } from '../src/shared/wordDiff'

test('only the changed word is marked, in both rows', () => {
  const split = wordParts('il canone è 800 euro', 'il canone è 850 euro')
  assert.deepEqual(
    split.before.filter((part) => part.changed).map((part) => part.text),
    ['800']
  )
  assert.deepEqual(
    split.after.filter((part) => part.changed).map((part) => part.text),
    ['850']
  )
  assert.equal(split.after.map((part) => part.text).join(''), 'il canone è 850 euro')
})

test('a removed row followed by an added one is paired; a lone one stays whole', () => {
  const diff = ['-1\tcosta 10 euro', '-2\tsolo qui', '+1\tcosta 12 euro', ' 3\tuguale', '-4\tsenza coppia'].join('\n')
  const found = changedWords(diff)
  assert.deepEqual([...found.keys()], [0, 2])
  assert.equal(found.has(1), false)
  assert.equal(found.has(4), false)
})

// Checks the pure parts of the search by meaning in project documents.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { fuseRanks, pieceStamp, rankPiecesByMeaning } from '../src/shared/documentMeaning'

test('the stamp changes when a piece changes or moves', () => {
  assert.equal(pieceStamp(['a', 'b']), pieceStamp(['a', 'b']))
  assert.notEqual(pieceStamp(['a', 'b']), pieceStamp(['a', 'c']))
  assert.notEqual(pieceStamp(['ab']), pieceStamp(['a', 'b']))
  assert.notEqual(pieceStamp(['a', 'b']), pieceStamp(['a']))
})

test('the pieces closest in meaning come first, and the far ones are left out', () => {
  const vectors = [
    [0, 1],
    [1, 0],
    [0.9, 0.1]
  ]
  assert.deepEqual(rankPiecesByMeaning([1, 0], vectors), [1, 2])
  assert.deepEqual(rankPiecesByMeaning([1, 0], []), [])
})

test('a piece found twice goes first, and none is repeated', () => {
  assert.deepEqual(fuseRanks([3, 1], [1, 7]), [1, 3, 7])
  assert.deepEqual(fuseRanks([], [4]), [4])
  assert.deepEqual(fuseRanks([], []), [])
  assert.ok(fuseRanks([0, 1, 2, 3, 4], [5, 6, 7, 8, 9]).length <= 5)
})

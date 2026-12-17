import assert from 'node:assert/strict'
import { test } from 'node:test'
import { pickFolderFiles } from '../src/shared/folderPick'
import { FILE_MAX } from '../src/shared/limits'

const kinds = ['pdf', 'txt']

test('takes the kinds that are read, in name order, and counts the rest', () => {
  const pick = pickFolderFiles(
    [
      { rel: 'b.pdf', size: 10 },
      { rel: 'a/c.TXT', size: 10 },
      { rel: 'photo.jpg', size: 10 },
      { rel: 'noext', size: 1 }
    ],
    kinds,
    10
  )
  assert.deepEqual(
    pick.take.map((file) => file.rel),
    ['a/c.TXT', 'b.pdf']
  )
  assert.equal(pick.otherKinds, 2)
})

test('leaves out files over the size limit and the ones that do not fit', () => {
  const pick = pickFolderFiles(
    [
      { rel: 'big.pdf', size: FILE_MAX + 1 },
      { rel: 'a.pdf', size: 1 },
      { rel: 'b.pdf', size: 1 },
      { rel: 'c.pdf', size: 1 }
    ],
    kinds,
    2
  )
  assert.deepEqual(pick.tooBig, ['big.pdf'])
  assert.deepEqual(
    pick.take.map((file) => file.rel),
    ['a.pdf', 'b.pdf']
  )
  assert.deepEqual(pick.noRoom, ['c.pdf'])
})

test('takes nothing when there is no room', () => {
  assert.deepEqual(pickFolderFiles([{ rel: 'a.pdf', size: 1 }], kinds, -3).noRoom, ['a.pdf'])
})

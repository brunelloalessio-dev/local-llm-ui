// Which windows can be photographed, and that only one that was shown can be asked for.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { WINDOWS_LISTED_MAX } from '../src/shared/limits'
import { photographable } from '../src/shared/windowPhoto'

const source = (id: string, name = 'Finestra', empty = false) => ({ id, name, empty })

test('Fioca’s own windows, the ones without a name and the empty ones are left out', () => {
  const listed = photographable(
    [
      source('window:1:0', 'Fioca'),
      source('window:2:0', 'Mail'),
      source('window:3:0', ' '),
      source('window:4:0', 'X', true)
    ],
    // The system numbers its own windows the same way, with another ending.
    ['window:1:1']
  )
  assert.deepEqual(
    listed.map((item) => item.name),
    ['Mail']
  )
})

test('whole screens never get in, and the list has an end', () => {
  assert.deepEqual(photographable([source('screen:1:0')], []), [])
  const many = Array.from({ length: 60 }, (_, index) => source(`window:${index}:0`))
  assert.equal(photographable(many, []).length, WINDOWS_LISTED_MAX)
})

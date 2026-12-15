// A translated answer remembers its language, on itself and on its earlier versions, so the screen
// can set it beside the original.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { requestVersions } from '../src/main/reply/request'

test('a version keeps the language it was translated into, only one of the listed ones', () => {
  const versions = requestVersions([
    { content: 'Ciao', translatedTo: 'English' },
    { content: 'Hallo', translatedTo: '<script>' }
  ])
  assert.deepEqual(
    versions?.map((version) => version.translatedTo),
    ['English', undefined]
  )
})

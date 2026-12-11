// Checks the choices for the shortcut of the quick window.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { isQuickShortcut, QUICK_SHORTCUTS, quickAccelerator, quickKeysLabel } from '../src/shared/quickShortcut'

test('every choice has keys, apart from off, and no two are the same', () => {
  for (const mac of [true, false]) {
    const keys = QUICK_SHORTCUTS.map((id) => quickAccelerator(id, mac)).filter(Boolean)
    assert.equal(keys.length, 3)
    assert.equal(new Set(keys).size, 3)
  }
  assert.equal(quickAccelerator('off', true), null)
  assert.equal(quickKeysLabel('off', false), '')
})

test('the default is the shortcut of before', () => {
  assert.equal(quickAccelerator('default', true), 'Alt+Space')
  assert.equal(quickAccelerator('default', false), 'CommandOrControl+Alt+Space')
})

test('only known ids are accepted', () => {
  assert.equal(isQuickShortcut('second'), true)
  assert.equal(isQuickShortcut('Alt+Q'), false)
  assert.equal(isQuickShortcut(undefined), false)
})

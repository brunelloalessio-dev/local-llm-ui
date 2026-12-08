// Checks where the window opens again (`shared/windowBounds.ts`).
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { windowToRestore } from '../src/shared/windowBounds'

// Two screens: the laptop and an external one to its right.
const laptop = { x: 0, y: 25, width: 1512, height: 920 }
const external = { x: 1512, y: 0, width: 2560, height: 1410 }

test('the window opens again where it was, if that screen is still there', () => {
  const saved = { x: 1800, y: 100, width: 1400, height: 900 }
  assert.deepEqual(windowToRestore(saved, [laptop, external]), { ...saved, massimizzata: false })
  assert.equal(windowToRestore(saved, [laptop]), null)
})

test('broken or too small sizes do no harm', () => {
  assert.equal(windowToRestore(null, [laptop]), null)
  assert.equal(windowToRestore({ x: 0, y: 30, width: 'larga', height: 700 }, [laptop]), null)
  const small = windowToRestore({ x: 50, y: 40, width: 200, height: 100, massimizzata: true }, [laptop])
  assert.deepEqual(small, { x: 50, y: 40, width: 920, height: 640, massimizzata: true })
})

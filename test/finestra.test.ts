// Checks where the window opens again (`shared/windowBounds.ts`).
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { windowToRestore } from '../src/shared/windowBounds'

// Two screens: the laptop and an external one to its right.
const portatile = { x: 0, y: 25, width: 1512, height: 920 }
const esterno = { x: 1512, y: 0, width: 2560, height: 1410 }

test('la finestra si riapre dov’era, se quello schermo c’è ancora', () => {
  const salvata = { x: 1800, y: 100, width: 1400, height: 900 }
  assert.deepEqual(windowToRestore(salvata, [portatile, esterno]), { ...salvata, massimizzata: false })
  assert.equal(windowToRestore(salvata, [portatile]), null)
})

test('misure rovinate o troppo piccole non fanno danni', () => {
  assert.equal(windowToRestore(null, [portatile]), null)
  assert.equal(windowToRestore({ x: 0, y: 30, width: 'larga', height: 700 }, [portatile]), null)
  const piccola = windowToRestore({ x: 50, y: 40, width: 200, height: 100, massimizzata: true }, [portatile])
  assert.deepEqual(piccola, { x: 50, y: 40, width: 920, height: 640, massimizzata: true })
})

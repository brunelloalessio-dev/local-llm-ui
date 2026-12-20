// The «risolvi» tool (`shared/exact/solve.ts`): equations, systems, derivatives, simplifying and areas, with mathjs.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { solveTool } from '../src/shared/exact/solve'

test('an equation of the first or second degree has its exact solutions', () => {
  assert.deepEqual(solveTool({ operazione: 'equazione', espressione: '2x+3=7' }).soluzioni, ['x = 2'])
  assert.deepEqual(solveTool({ operazione: 'equazione', espressione: 'x^2-5x+6=0' }).soluzioni, ['x = 2', 'x = 3'])
  assert.deepEqual(solveTool({ operazione: 'equazione', espressione: 'x^2+1=0' }).soluzioni, [])
  assert.match(String(solveTool({ operazione: 'equazione', espressione: 'x^2+1=0' }).nota), /reale/)
})

test('other equations are solved by numbers, and say so', () => {
  const cubic = solveTool({ operazione: 'equazione', espressione: 'x^3 - 6x^2 + 11x - 6 = 0' })
  assert.deepEqual(cubic.soluzioni, ['x = 1', 'x = 2', 'x = 3'])
  const power = solveTool({ operazione: 'equazione', espressione: '2^x = 8' })
  assert.deepEqual(power.soluzioni, ['x = 3'])
  assert.equal(power.approssimato, true)
})

test('a linear system, a derivative, a simplification and an area', () => {
  assert.deepEqual(solveTool({ operazione: 'sistema', espressione: 'x+y=10; x-y=2' }).soluzioni, ['x = 6', 'y = 4'])
  assert.equal(solveTool({ operazione: 'derivata', espressione: 'x^3+2x', variabile: 'x' }).risultato, '3 * x ^ 2 + 2')
  assert.equal(solveTool({ operazione: 'semplifica', espressione: '2x + 3x - x' }).risultato, '4 * x')
  assert.equal(solveTool({ operazione: 'integrale', espressione: 'x^2', variabile: 'x', da: 0, a: 3 }).risultato, '9')
})

test('anything but plain mathematics is refused before mathjs reads it', () => {
  for (const espressione of [
    'import({}, {})',
    'createUnit("x")',
    'x = "a"',
    'evaluate(1)',
    '[1,2]',
    'f(x) = 1',
    'x'.repeat(400)
  ])
    assert.ok('errore' in solveTool({ operazione: 'semplifica', espressione }), espressione)
  assert.ok('errore' in solveTool({ operazione: 'equazione', espressione: 'x+y=3' }))
  assert.ok('errore' in solveTool({ operazione: 'sistema', espressione: 'x*y=3; x+y=4' }))
  assert.ok('errore' in solveTool({ operazione: 'magia', espressione: 'x' }))
})

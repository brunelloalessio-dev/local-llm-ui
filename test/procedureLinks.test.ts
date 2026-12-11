// Checks that a project and an automation keep the procedure they are linked to.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { normalizeAutomation } from '../src/shared/automations'
import { normalizeNotebooks } from '../src/shared/notebooks'

test('a project keeps its starting procedure, and drops an empty one', () => {
  const { quaderni } = normalizeNotebooks({
    quaderni: [
      { id: 'a', nome: 'Casa', nota: '', procedureId: ' p1 ' },
      { id: 'b', nome: 'Lavoro', nota: '', procedureId: 5 }
    ]
  })
  assert.equal(quaderni[0].procedureId, 'p1')
  assert.equal(quaderni[1].procedureId, undefined)
})

test('an automation keeps its procedure', () => {
  const base = { id: 'x', richiesta: 'Riassumi', ora: '08:00', giorni: [1] }
  assert.equal(normalizeAutomation({ ...base, procedureId: 'p1' })?.procedureId, 'p1')
  assert.equal('procedureId' in (normalizeAutomation(base) ?? {}), false)
})

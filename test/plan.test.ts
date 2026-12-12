import assert from 'node:assert/strict'
import { test } from 'node:test'
import { withoutPlanText } from '../src/shared/plan'

test('withoutPlanText drops a plan tool written as text', () => {
  assert.equal(withoutPlanText('Fatto.\n\npasso_fatto(numero=2)'), 'Fatto.')
  assert.equal(withoutPlanText('Ecco `passo_fatto` come funziona'), 'Ecco `passo_fatto` come funziona')
})

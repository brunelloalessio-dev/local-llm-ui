// Checks what the model may hand to a helper, and that the summary coming back is bounded.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { delegationFromArgs, delegationSummary } from '../src/shared/delegation'
import { DELEGATE_ANSWER_MAX, DELEGATE_TASK_MAX } from '../src/shared/limits'
import { countSearchCalls } from '../src/shared/deepSearch'

test('a task is trimmed and cut, an empty one is refused', () => {
  assert.deepEqual(delegationFromArgs({ compito: '  Confronta i prezzi  ' }), { task: 'Confronta i prezzi' })
  const long = delegationFromArgs({ compito: 'a'.repeat(DELEGATE_TASK_MAX + 50) })
  assert.ok('task' in long && long.task.length === DELEGATE_TASK_MAX)
  assert.ok('errore' in delegationFromArgs({ compito: '   ' }))
  assert.ok('errore' in delegationFromArgs({}))
})

test('the summary never exceeds the limit', () => {
  assert.equal(delegationSummary(' ok \n'), 'ok')
  assert.equal(delegationSummary('x'.repeat(DELEGATE_ANSWER_MAX + 10)).length, DELEGATE_ANSWER_MAX)
})

test('a delegation counts as research already done', () => {
  const effort = { searches: 0, pages: 0, nudges: 0 }
  countSearchCalls(effort, ['delega'])
  assert.deepEqual(effort, { searches: 1, pages: 2, nudges: 0 })
})

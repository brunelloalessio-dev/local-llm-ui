// The three groups of the automations, and when one waits to be looked at.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { groupedAutomations, isUntouched, nextStep, stoppedRuns, waitingCount } from '../src/shared/automationGroups'
import { MORNING_ID, normalizeAutomation, readyToSave, type Automation } from '../src/shared/automations'
import { TESTI } from '../src/shared/lingue/index'

const one = (id: string, more: Partial<Automation> = {}): Automation => ({
  ...normalizeAutomation({ id, nome: id, richiesta: 'x', ora: '08:00', giorni: [1], attiva: true })!,
  ...more
})
const ids = (list: Automation[]) => list.map(({ id }) => id)

test('what waits comes first, what is off is over, and one put out now stays where it was', () => {
  const all = [
    one('a'),
    one('b', { attiva: false }),
    one('c', { unseen: true, attiva: false }),
    one('d', { attiva: false })
  ]
  const groups = groupedAutomations(all, new Set(['d']))
  assert.deepEqual([ids(groups.waiting), ids(groups.running), ids(groups.finished)], [['c'], ['a', 'd'], ['b']])
})

test('the digest nobody ever switched on is a ready-made one, not one that is over', () => {
  const digest = one('digest', { attiva: false })
  assert.ok(isUntouched(digest))
  assert.ok(!isUntouched({ ...digest, attiva: true }))
  assert.ok(!isUntouched({ ...digest, log: [{ at: 1, durationMs: 1, failed: false, preview: '' }] }))
  assert.ok(!isUntouched(one('spesa', { attiva: false })))
})

test('the button opens the answer, and runs again what was missed, failed or deleted', () => {
  const run = { at: 1, durationMs: 1, failed: false, preview: '', chatId: 'chat' }
  const chats = new Set(['chat'])
  assert.deepEqual(nextStep(one('a', { log: [run] }), chats), { chatId: 'chat' })
  assert.equal(nextStep(one('a', { log: [run, { ...run, missed: 'off' }] }), chats), 'again')
  assert.equal(nextStep(one('a', { log: [{ ...run, failed: true }] }), chats), 'again')
  assert.equal(nextStep(one('a', { log: [run] }), new Set()), 'again')
})

test('only the computer says that one waits: saving it from a screen changes nothing', () => {
  const now = new Date()
  assert.equal(readyToSave(one('a', { unseen: true }), one('a'), now).unseen, undefined)
  assert.equal(readyToSave(one('a'), one('a', { unseen: true }), now).unseen, true)
  assert.equal(normalizeAutomation({ ...one('a'), unseen: true })?.unseen, true)
})

test('the morning sheet names what was missed or went wrong, until it is looked at, and never itself', () => {
  const run = { at: 1, durationMs: 1, failed: false, preview: '' }
  const missed = { ...run, at: 2, missed: 'off' as const }
  const all = [
    one('missed', { unseen: true, log: [run, missed] }),
    one('failed', { unseen: true, log: [{ ...run, failed: true }] }),
    one('answered', { unseen: true, log: [missed, run] }),
    one('looked', { log: [missed] }),
    one(MORNING_ID, { unseen: true, log: [missed] })
  ]
  assert.equal(waitingCount(all), 4)
  assert.deepEqual(stoppedRuns(all, TESTI.it.automations), [
    { name: 'missed', at: 2, why: 'missed' },
    { name: 'failed', at: 1, why: 'failed' }
  ])
})

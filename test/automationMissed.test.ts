// The runs that never started because the computer was off (`shared/automationMissed.ts`), and how the history shows them.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { missedRuns } from '../src/shared/automationMissed'
import { automationRuns } from '../src/shared/automationRuns'
import { heldUntil, lastRunLabel, type Automation } from '../src/shared/automations'
import { TESTI } from '../src/shared/lingue/index'

const day = (date: number, hours = 0, minutes = 0) => new Date(2026, 11, date, hours, minutes)
const at = (when: Date) => when.getTime()
/** Every day at 8, in force since the 1st. */
const daily = (more: Partial<Automation> = {}): Automation => ({
  id: 'a',
  nome: 'Rassegna',
  richiesta: 'x',
  ora: '08:00',
  giorni: [0, 1, 2, 3, 4, 5, 6],
  quadernoId: '',
  webSearch: false,
  mode: 'chat',
  attiva: true,
  dal: at(day(1)),
  ...more
})
const ran = (when: Date) => ({ at: at(when), durationMs: 1000, failed: false, preview: 'ok' })

test('days with the computer off are missed, but not one that can still run', () => {
  const automation = daily({ log: [ran(day(14, 8))] })
  // On the 17th at 10 today’s run is still made up for by itself.
  assert.deepEqual(missedRuns(automation, day(17, 10)), [at(day(15, 8)), at(day(16, 8))])
  // At 17 its eight hours are over.
  assert.deepEqual(missedRuns(automation, day(17, 17)), [at(day(15, 8)), at(day(16, 8)), at(day(17, 8))])
})

test('what ran late, had nothing new, or was not in force is not missed', () => {
  // Made up for at 15:50: that day is done.
  assert.deepEqual(missedRuns(daily({ log: [ran(day(16, 15, 50))] }), day(16, 23)), [])
  // A folder with nothing new leaves no line, only the outcome of the day.
  const quiet = daily({ esito: { giorno: '2026-12-16', tentativi: 1, fatto: true, quando: at(day(16, 8)) } })
  assert.deepEqual(missedRuns(quiet, day(16, 23)), [])
  assert.deepEqual(missedRuns(daily({ dal: at(day(16, 9)) }), day(16, 23)), [])
  assert.deepEqual(missedRuns(daily({ attiva: false }), day(16, 23)), [])
  assert.deepEqual(missedRuns(daily({ beforeEvent: 30 } as Partial<Automation>), day(16, 23)), [])
  // During a pause nothing was meant to start.
  assert.deepEqual(missedRuns(heldUntil([daily()], at(day(16, 12)))[0], day(16, 23)), [])
})

test('a long absence leaves only the last few, and a monthly one is found weeks later', () => {
  const missed = missedRuns(daily({ dal: at(new Date(2026, 5, 1)) }), day(20, 23))
  assert.equal(missed.length, 5)
  assert.equal(missed.at(-1), at(day(20, 8)))
  const monthly = daily({ monthDay: 1, dal: at(new Date(2026, 10, 20)) })
  assert.deepEqual(missedRuns(monthly, day(24)), [at(day(1, 8))])
})

test('the history says it, and offers the last one until something has run since', () => {
  const missed = { at: at(day(16, 8)), durationMs: 0, failed: false, preview: '', missed: 'off' as const }
  const log = [ran(day(14, 8)), { ...missed, at: at(day(15, 8)) }, missed]
  const lines = automationRuns([], 'a', log)
  assert.deepEqual(
    lines.map((line) => [line.missed === 'off', line.canRunNow === true]),
    [
      [true, true],
      [true, false],
      [false, false]
    ]
  )
  const since = { id: 'c', automationId: 'a', createdAt: at(day(16, 18)), updatedAt: at(day(16, 18)), messages: [] }
  assert.equal(
    automationRuns([since], 'a', log).some((line) => line.canRunNow),
    false
  )
  const words = TESTI.it.automations
  assert.match(lastRunLabel(daily({ log }), day(16, 18), words), /Saltata oggi alle 08:00: il computer era spento/)
  // With the computer on, it was something else: the model off, the battery, other answers.
  const busy = [ran(day(14, 8)), { ...missed, missed: 'busy' as const }]
  assert.match(lastRunLabel(daily({ log: busy }), day(16, 18), words), /Saltata oggi alle 08:00: il modello/)
  // Made by hand since: the line is about that one.
  assert.match(
    lastRunLabel(daily({ log: [...log, ran(day(16, 17))] }), day(16, 18), words),
    /Ultima volta: oggi alle 17:00/
  )
  assert.match(
    lastRunLabel(
      daily({ log, esito: { giorno: '2026-12-16', tentativi: 1, fatto: true, quando: at(day(16, 9)) } }),
      day(16, 18),
      words
    ),
    /Ultima volta/
  )
})

import { MAX_AUTOMATIONS } from '../src/shared/limits'
// Checks when an automation runs, retries and catches up, and how saved ones are cleaned
// (`shared/automations.ts`).
import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  dueTime,
  automationFromDigest,
  readyToSave,
  normalizeAutomation,
  normalizeAutomations,
  newAttempt,
  nextDueRun,
  type Automation
} from '../src/shared/automations'
import { isDue, atTime } from '../src/shared/digest'

// Daylight saving time must be tried where it exists: GitHub runs in UTC.
process.env.TZ = 'Europe/Rome'

/** A moment in December 2026, where the 7th is a Monday. */
const at = (day: number, hours: number, minutes = 0) => new Date(2026, 11, day, hours, minutes)
const EVERY_DAY = [0, 1, 2, 3, 4, 5, 6]

/**
 * An automation that is on, every day at 12:30.
 *
 * @param extra Fields to change.
 */
function automation(extra: Partial<Automation> = {}): Automation {
  return {
    id: 'a',
    nome: 'Notizie a pranzo',
    richiesta: 'Le notizie di oggi.',
    ora: '12:30',
    giorni: EVERY_DAY,
    quadernoId: '',
    webSearch: true,
    mode: 'chat',
    attiva: true,
    dal: 0,
    ...extra
  }
}

test('it is due at the chosen time and is caught up within 8 hours', () => {
  const a = automation()
  assert.equal(dueTime(a, at(7, 12, 29)), null)
  assert.deepEqual(dueTime(a, at(7, 12, 30)), at(7, 12, 30))
  assert.deepEqual(dueTime(a, at(7, 20, 30)), at(7, 12, 30))
  assert.equal(dueTime(a, at(7, 20, 31)), null)
  assert.equal(dueTime({ ...a, attiva: false }, at(7, 13)), null)
})

test('three attempts, a quarter of an hour apart', () => {
  let a = automation()
  for (const [minutes, count] of [
    [30, 1],
    [45, 2],
    [60, 3]
  ]) {
    const now = at(7, 12, minutes)
    const due = dueTime(a, now)!
    a = { ...a, esito: newAttempt(a, due, now) }
    assert.equal(a.esito!.tentativi, count)
    assert.equal(dueTime(a, at(7, 12, minutes + 14)), null)
  }
  assert.equal(dueTime(a, at(7, 14)), null)
  assert.ok(dueTime(a, at(8, 12, 30)))
  assert.equal(dueTime({ ...a, esito: { ...a.esito!, tentativi: 1, fatto: true } }, at(7, 14)), null)
})

test('after midnight it catches up yesterday’s, without skipping tonight’s', () => {
  const mondays = automation({ ora: '23:00', giorni: [1] })
  const due = dueTime(mondays, at(8, 2))!
  assert.deepEqual(due, at(7, 23))
  const outcome = { ...newAttempt(mondays, due, at(8, 2)), fatto: true }
  assert.equal(outcome.giorno, '2026-12-07')
  assert.equal(dueTime({ ...mondays, esito: outcome }, at(8, 2, 30)), null)
  assert.ok(dueTime({ ...mondays, giorni: EVERY_DAY, esito: outcome }, at(8, 23)))
  assert.equal(dueTime(mondays, at(8, 7, 1)), null)

  // An attempt made before midnight still counts after it.
  const failed = { giorno: '2026-12-07', tentativi: 2, fatto: false, quando: at(7, 23, 50).getTime() }
  assert.equal(dueTime({ ...mondays, esito: failed }, at(8, 0)), null)
  assert.equal(newAttempt({ ...mondays, esito: failed }, at(7, 23), at(8, 0, 5)).tentativi, 3)
  assert.ok(dueTime({ ...mondays, esito: failed }, at(8, 0, 5)))
})

test('on the days not chosen it does not run', () => {
  const mondays = automation({ ora: '07:00', giorni: [1] })
  assert.ok(dueTime(mondays, at(7, 7)))
  assert.equal(dueTime(mondays, at(8, 7)), null)
  // The day that counts is that of the appointment, not the one in which it is caught up.
  assert.equal(dueTime({ ...mondays, ora: '23:00', giorni: [2] }, at(8, 2)), null)
})

test('a time already past when it is created, changed or turned on again waits for the next time', () => {
  const created = readyToSave(automation(), undefined, at(7, 14))
  assert.equal(dueTime(created, at(7, 14)), null)
  assert.ok(dueTime(created, at(8, 12, 30)))
  // The time of the current minute, instead, does run.
  assert.ok(dueTime(readyToSave(automation(), undefined, new Date(2026, 11, 7, 12, 30, 40)), at(7, 12, 31)))

  const earlier = automation({ dal: 5, esito: { giorno: '2026-12-06', tentativi: 1, fatto: true, quando: 1 } })
  const now = at(7, 14)
  const renamed = readyToSave({ ...earlier, nome: 'Altro', dal: 999, esito: undefined }, earlier, now)
  assert.deepEqual({ dal: renamed.dal, esito: renamed.esito }, { dal: 5, esito: earlier.esito })
  assert.equal(readyToSave({ ...earlier, attiva: false }, earlier, now).dal, 5)
  assert.equal(readyToSave({ ...earlier, ora: '09:00' }, earlier, now).dal, now.getTime())
  assert.equal(readyToSave({ ...earlier, giorni: [1] }, earlier, now).dal, now.getTime())
  assert.equal(readyToSave(earlier, { ...earlier, attiva: false }, now).dal, now.getTime())
})

// With no daylight saving time in this zone there is nothing to try.
const noDaylightSaving = new Date(2027, 0, 1).getTimezoneOffset() === new Date(2027, 6, 1).getTimezoneOffset()

test('with the clock change it runs once only', { skip: noDaylightSaving }, () => {
  const nightly = automation({ ora: '02:30' })
  // 28 March 2027: 02:30 does not exist, it runs at 03:30.
  assert.equal(dueTime(nightly, new Date(2027, 2, 28, 1, 59)), null)
  assert.equal(dueTime(nightly, new Date(2027, 2, 28, 3, 30))?.getDate(), 28)
  // The 23-hour day does not move the catch-up of the one of the evening before.
  assert.deepEqual(dueTime(automation({ ora: '23:00' }), new Date(2027, 2, 28, 7)), new Date(2027, 2, 27, 23))

  // 31 October 2027: 02:30 happens twice.
  const earlier = new Date('2027-10-31T02:30:00+02:00')
  const second = new Date('2027-10-31T02:30:00+01:00')
  const due = dueTime(nightly, earlier)!
  const outcome = { ...newAttempt(nightly, due, earlier), fatto: true }
  assert.equal(dueTime({ ...nightly, esito: outcome }, second), null)
})

test('when more than one is due it chooses the one waiting longest', () => {
  const late = automation({ id: 'tarda', ora: '08:00' })
  const early = automation({ id: 'presto', ora: '07:00' })
  const yesterdays = automation({ id: 'ieri', ora: '23:00' })
  // Id of the automation that would run now.
  const chosen = (list: Automation[], now: Date) => nextDueRun(list, now)?.automazione.id
  assert.equal(chosen([late, early], at(8, 9)), 'presto')
  assert.equal(chosen([late, early, yesterdays], at(8, 6)), 'ieri')
  assert.equal(chosen([late, { ...late, id: 'gemella' }], at(8, 9)), 'tarda')
  // One that failed waits its quarter of an hour and meanwhile the others go.
  const failed = { ...early, esito: newAttempt(early, at(8, 7), at(8, 9)) }
  assert.equal(chosen([late, failed], at(8, 9, 5)), 'tarda')
  assert.equal(nextDueRun([], at(8, 9)), null)
})

test('it cleans what arrives from disk or from outside', () => {
  const good = automation({ esito: { giorno: '2026-12-07', tentativi: 1, fatto: true, quando: 1 } })
  assert.deepEqual(normalizeAutomation(JSON.parse(JSON.stringify(good))), good)
  for (const broken of [
    null,
    'x',
    { ...good, id: '' },
    { ...good, richiesta: '  ' },
    { ...good, ora: '25:00' },
    { ...good, giorni: [7, '1'] }
  ]) {
    assert.equal(normalizeAutomation(broken), null)
  }
  const cleaned = normalizeAutomation({
    id: 'b',
    nome: '  La   mia\nsettimana ',
    richiesta: 'x'.repeat(9000),
    ora: '07:00',
    giorni: [5, 1, 1, 9],
    mode: 'altro',
    attiva: 'sì',
    esito: { giorno: 'ieri' },
    inPiu: true
  })!
  assert.deepEqual(
    { ...cleaned, richiesta: cleaned.richiesta.length },
    {
      ...automation(),
      id: 'b',
      nome: 'La mia settimana',
      richiesta: 4000,
      ora: '07:00',
      giorni: [1, 5],
      attiva: false,
      esito: undefined
    }
  )
  const many = Array.from({ length: 30 }, (_, n) => automation({ id: String(n) }))
  assert.equal(normalizeAutomations([good, good, null, ...many]).length, MAX_AUTOMATIONS)
  assert.deepEqual(normalizeAutomations(undefined), [])
})

test('today’s digest becomes the first automation', () => {
  const last = { giorno: '2026-12-07', tentativi: 2, fatto: true, quando: at(7, 6, 45).getTime() }
  const turnedOn = automationFromDigest('06:15', last, false)
  assert.deepEqual(
    { ora: turnedOn.ora, attiva: turnedOn.attiva, esito: turnedOn.esito },
    { ora: '06:15', attiva: true, esito: last }
  )
  assert.deepEqual(normalizeAutomation(turnedOn), turnedOn)
  assert.equal(dueTime(turnedOn, at(7, 8)), null)
  assert.equal(automationFromDigest('', last, true).attiva, false)
  assert.equal(automationFromDigest('', undefined, true).ora, '07:30')

  // Same answers as the old digest, at every moment of the day.
  const failed = { ...last, fatto: false }
  for (const outcome of [undefined, last, failed]) {
    for (let minutes = 0; minutes < 24 * 60; minutes += 5) {
      const now = at(7, 0, minutes)
      const created = dueTime(automationFromDigest('06:15', outcome, false), now)
      assert.equal(created !== null, isDue(atTime(now, '06:15'), now, outcome), now.toString())
    }
  }
})

test('the history of attempts is the computer’s: kept on save, cleaned on read', () => {
  const base = normalizeAutomation({
    id: 'a',
    richiesta: 'x',
    ora: '08:00',
    giorni: [1],
    attiva: true,
    log: [
      { at: 5, durationMs: 10, failed: true, preview: ' a\n b ' },
      { at: 'x', durationMs: 1, failed: false, preview: '' }
    ]
  })!
  assert.deepEqual(base.log, [{ at: 5, durationMs: 10, failed: true, preview: 'a b' }])
  const saved = readyToSave({ ...base, log: [] }, base, at(7, 9))
  assert.equal(saved.log?.length, 1)
  assert.equal(readyToSave({ ...base, log: base.log }, undefined, at(7, 9)).log, undefined)
})

test('the model of an automation is kept when it is a name, and dropped when it is not', () => {
  const row = { id: 'a', richiesta: 'x', ora: '07:00', giorni: [1] }
  assert.equal(normalizeAutomation({ ...row, model: ' qwen3.5:9b ' })?.model, 'qwen3.5:9b')
  assert.equal(normalizeAutomation({ ...row, model: '' })?.model, undefined)
  assert.equal(normalizeAutomation({ ...row, model: 42 })?.model, undefined)
  assert.equal(normalizeAutomation({ ...row, model: 'x'.repeat(1500) })?.model, undefined)
})

// Checks the automations that run once a month (`shared/monthDay.ts` and its use in
// `shared/automations.ts`): short months, leap years, working days and catching up.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  dueTime,
  nextRunLabel,
  normalizeAutomation,
  readyToSave,
  repeatLabel,
  type Automation
} from '../src/shared/automations'
import { dayInMonth, daysInMonth, isMonthDay, runsOn } from '../src/shared/monthDay'
import { automations as italian } from '../src/shared/lingue/it/automations'
import { automations as english } from '../src/shared/lingue/en/automations'

process.env.TZ = 'Europe/Rome'

/**
 * A monthly automation that is on, at 09:00.
 *
 * @param extra Fields to change.
 * @returns the automation
 */
function monthly(extra: Partial<Automation> = {}): Automation {
  return {
    id: 'm',
    nome: 'Affitto',
    richiesta: 'Ricordami l’affitto.',
    ora: '09:00',
    giorni: [0, 1, 2, 3, 4, 5, 6],
    monthDay: 15,
    quadernoId: '',
    webSearch: false,
    mode: 'chat',
    attiva: true,
    dal: 0,
    ...extra
  }
}

test('months have their own length, leap years included', () => {
  assert.equal(daysInMonth(2026, 1), 28)
  assert.equal(daysInMonth(2028, 1), 29)
  assert.equal(daysInMonth(2100, 1), 28)
  assert.equal(daysInMonth(2000, 1), 29)
  assert.equal(daysInMonth(2026, 3), 30)
  assert.equal(daysInMonth(2026, 11), 31)
})

test('a numbered day past the end of a short month becomes its last day', () => {
  assert.equal(dayInMonth(31, 2027, 1), 28)
  assert.equal(dayInMonth(30, 2028, 1), 29)
  assert.equal(dayInMonth(31, 2026, 3), 30)
  assert.equal(dayInMonth(31, 2026, 11), 31)
  assert.equal(dayInMonth('last', 2028, 1), 29)
})

test('working days skip Saturday and Sunday', () => {
  // 1 August 2026 is a Saturday, 31 October 2026 a Saturday, 31 May 2026 a Sunday.
  assert.equal(dayInMonth('firstWorkday', 2026, 7), 3)
  assert.equal(dayInMonth('lastWorkday', 2026, 9), 30)
  assert.equal(dayInMonth('lastWorkday', 2026, 4), 29)
  assert.equal(dayInMonth('firstWorkday', 2026, 11), 1)
})

test('a monthly automation runs on its day only, whatever the weekday', () => {
  assert.ok(runsOn(new Date(2026, 1, 28, 9), [], 31))
  assert.ok(!runsOn(new Date(2026, 1, 27, 9), [], 31))
  assert.ok(runsOn(new Date(2026, 11, 7), [1]))
  assert.ok(!runsOn(new Date(2026, 11, 7), [1], 15))
  const rent = monthly()
  assert.deepEqual(dueTime(rent, new Date(2026, 11, 15, 9)), new Date(2026, 11, 15, 9))
  assert.equal(dueTime(rent, new Date(2026, 11, 16, 9)), null)
  assert.deepEqual(dueTime({ ...rent, monthDay: 'last' }, new Date(2027, 1, 28, 10)), new Date(2027, 1, 28, 9))
})

test('with the computer off it is caught up within 8 hours, also after midnight', () => {
  const late = monthly({ ora: '23:00', monthDay: 'last' })
  // The last day of February 2027 at 23:00, caught up at 3 in the morning of 1 March.
  assert.deepEqual(dueTime(late, new Date(2027, 2, 1, 3)), new Date(2027, 1, 28, 23))
  assert.equal(dueTime(late, new Date(2027, 2, 1, 7, 1)), null)
  // Created after its time has passed: it waits for next month.
  const created = readyToSave(monthly(), undefined, new Date(2026, 11, 15, 10))
  assert.equal(dueTime(created, new Date(2026, 11, 15, 10)), null)
})

test('changing the day of the month starts the schedule again', () => {
  const saved = readyToSave(monthly(), undefined, new Date(2026, 11, 1))
  const moved = readyToSave({ ...saved, monthDay: 20 }, saved, new Date(2026, 11, 10))
  assert.equal(moved.dal, new Date(2026, 11, 10).getTime())
  assert.equal(readyToSave({ ...saved }, saved, new Date(2026, 11, 10)).dal, saved.dal)
})

test('only valid days are kept from disk or the network', () => {
  assert.ok(isMonthDay(1) && isMonthDay(31) && isMonthDay('lastWorkday'))
  assert.ok(!isMonthDay(0) && !isMonthDay(32) && !isMonthDay(1.5) && !isMonthDay('first') && !isMonthDay('15'))
  assert.equal(normalizeAutomation({ ...monthly(), monthDay: 40 })?.monthDay, undefined)
  assert.equal(normalizeAutomation({ ...monthly(), monthDay: 'last' })?.monthDay, 'last')
})

test('it reads in both languages, and the next run far away shows its date', () => {
  assert.equal(repeatLabel([], italian, 15), 'Ogni mese, il giorno 15')
  assert.equal(repeatLabel([], italian, 'lastWorkday'), 'L’ultimo giorno lavorativo del mese')
  assert.equal(repeatLabel([], english, 1), 'Every month on the 1st')
  assert.equal(repeatLabel([], english, 22), 'Every month on the 22nd')
  assert.equal(repeatLabel([], english, 13), 'Every month on the 13th')
  assert.equal(english.midSentence(repeatLabel([], english, 'last')), 'the last day of the month')
  const rent = monthly()
  assert.equal(nextRunLabel(rent, new Date(2026, 11, 16, 9), italian), 'Il 15 gennaio')
  assert.equal(nextRunLabel(rent, new Date(2026, 11, 14, 9), italian), 'Domani')
  // Today's one done: the next is in January, not «today».
  const done = { ...rent, esito: { giorno: '2026-12-15', tentativi: 1, fatto: true, quando: 0 } }
  assert.equal(nextRunLabel(done, new Date(2026, 11, 15, 8), italian), 'Il 15 gennaio')
})

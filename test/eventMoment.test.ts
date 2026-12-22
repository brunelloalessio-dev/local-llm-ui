// Checks the day and time picked by hand on an event card: how they change the event, how they travel, what is refused.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import type { EventProposal } from '../src/shared/calendarEvent'
import { hourAfter, momentOf, momentText, movedByText, movedTo } from '../src/shared/eventMoment'

const dentist: EventProposal = {
  title: 'Dentista',
  start: '2026-12-23 15:00',
  end: '2026-12-23 16:00',
  allDay: false,
  alert: 15
}

test('the moment of an event reads as a day and two times, and going back changes nothing', () => {
  assert.deepEqual(momentOf(dentist), { day: '2026-12-23', from: '15:00', to: '16:00', allDay: false })
  assert.deepEqual(movedTo(dentist, momentOf(dentist)), dentist)
})

test('a new day keeps the times, and an end before the start falls on the day after', () => {
  const moved = movedTo(dentist, { ...momentOf(dentist), day: '2026-12-31' })
  assert.deepEqual([moved.start, moved.end], ['2026-12-31 15:00', '2026-12-31 16:00'])
  const night = movedTo(dentist, { day: '2026-12-31', from: '23:00', to: '01:30', allDay: false })
  assert.deepEqual([night.start, night.end], ['2026-12-31 23:00', '2027-01-01 01:30'])
})

test('all day drops the times and an alert it cannot have; the time comes back when it is taken off', () => {
  const whole = movedTo(dentist, { ...momentOf(dentist), allDay: true })
  assert.deepEqual([whole.start, whole.end, whole.allDay, whole.alert], ['2026-12-23', '2026-12-23', true, undefined])
  const timed = movedTo(whole, { ...momentOf(whole), allDay: false })
  assert.equal(timed.allDay, false)
  assert.match(timed.start, /^2026-12-23 \d\d:\d\d$/)
})

test('an all-day event of three days stays three days long when it moves', () => {
  const trip: EventProposal = { title: 'Gita', start: '2026-12-30', end: '2027-01-01', allDay: true }
  const moved = movedTo(trip, { ...momentOf(trip), day: '2026-02-27' })
  assert.deepEqual([moved.start, moved.end], ['2026-02-27', '2026-03-01'])
})

test('a reminder has one moment only', () => {
  const call: EventProposal = {
    title: 'Chiama',
    start: '2026-12-23 15:00',
    end: '2026-12-23 15:00',
    allDay: false,
    reminder: true
  }
  const moved = movedTo(call, { ...momentOf(call), from: '18:30' })
  assert.deepEqual([moved.start, moved.end], ['2026-12-23 18:30', '2026-12-23 18:30'])
})

test('the moment travels as text without the separators of the list, and comes back the same', () => {
  const text = momentText(dentist)
  assert.doesNotMatch(text, /[,:]/)
  assert.deepEqual(movedByText({ ...dentist, start: '2026-01-01 09:00', end: '2026-01-01 10:00' }, text), dentist)
  const day: EventProposal = { title: 'Festa', start: '2026-12-25', end: '2026-12-25', allDay: true }
  assert.deepEqual(movedByText(dentist, momentText(day)), {
    title: 'Dentista',
    start: day.start,
    end: day.end,
    allDay: true
  })
})

test('a moment that does not exist, ends before it starts or lasts more than a day is refused', () => {
  for (const wrong of [
    '',
    'domani',
    '20260230T1000/20260230T1100',
    '20261223T1600/20261223T1500',
    '20261223T1000/20261225T1000',
    '20261223T1000/20261223',
    '20261223T2500/20261223T2600',
    7
  ])
    assert.equal(movedByText(dentist, wrong), null, String(wrong))
})

test('a reminder that becomes an event lasts an hour, not until the same time of the day after', () => {
  const call: EventProposal = { ...dentist, title: 'Chiamare', end: dentist.start, alert: undefined }
  assert.equal(momentOf(call).to, '16:00')
  const moved = movedTo(call, { ...momentOf(call), day: '2026-12-24' })
  assert.deepEqual([moved.start, moved.end], ['2026-12-24 15:00', '2026-12-24 16:00'])
  assert.equal(hourAfter('23:30'), '00:30')
})

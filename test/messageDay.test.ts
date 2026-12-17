import assert from 'node:assert/strict'
import { test } from 'node:test'
import { dayLabel, sameDay, timeLabel } from '../src/shared/messageDay'

const words = { today: 'Oggi', yesterday: 'Ieri' }
const noon = (year: number, month: number, day: number) => new Date(year, month - 1, day, 12, 0).getTime()

test('the heading is today, yesterday, then weekday and number, then the date', () => {
  const now = noon(2026, 12, 17)
  assert.equal(dayLabel(noon(2026, 12, 17), now, 'it', words), 'Oggi')
  assert.equal(dayLabel(noon(2026, 12, 16), now, 'it', words), 'Ieri')
  assert.equal(dayLabel(noon(2026, 12, 14), now, 'it', words), 'lunedì 14')
  assert.equal(dayLabel(noon(2026, 12, 14), now, 'en', words), 'Monday 14')
  assert.equal(dayLabel(noon(2026, 11, 2), now, 'it', words), '2 novembre')
  assert.equal(dayLabel(noon(2025, 11, 2), now, 'it', words), '2 novembre 2025')
})

test('two hours of the same calendar day are the same day, even across noon', () => {
  assert.equal(sameDay(new Date(2026, 11, 17, 0, 5).getTime(), new Date(2026, 11, 17, 23, 55).getTime()), true)
  assert.equal(sameDay(new Date(2026, 11, 17, 23, 55).getTime(), new Date(2026, 11, 18, 0, 5).getTime()), false)
})

test('the hour has two digits', () => {
  assert.match(timeLabel(new Date(2026, 11, 17, 9, 5).getTime(), 'it'), /^09[:.]05$/)
})

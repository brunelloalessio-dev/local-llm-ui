import assert from 'node:assert/strict'
import { test } from 'node:test'
import { dayLeft, waxHeight, waxTop } from '../src/shared/waxCandle'

/** Today at an hour. */
const at = (hour: number, minute = 0) => new Date(2026, 11, 24, hour, minute)

test('the candle of the day is whole until 6, half at 15 and a stub before midnight', () => {
  assert.equal(dayLeft(at(0)), 1)
  assert.equal(dayLeft(at(5, 59)), 1)
  assert.equal(dayLeft(at(6)), 1)
  assert.equal(dayLeft(at(15)), 0.5)
  assert.ok(dayLeft(at(23, 59)) > 0 && dayLeft(at(23, 59)) < 0.01)
})

test('it never grows between 6 and midnight', () => {
  const day = Array.from({ length: 18 * 4 }, (_, quarter) => dayLeft(at(6, quarter * 15)))
  assert.ok(day.every((left, index) => index === 0 || left < day[index - 1]))
})

test('a stub remains, and the foot of the wax never moves', () => {
  assert.equal(waxHeight(0), waxHeight(-1))
  assert.equal(waxHeight(1), waxHeight(2))
  assert.ok(waxHeight(0) > 0)
  assert.equal(waxTop(1) + waxHeight(1), waxTop(0) + waxHeight(0))
})

import assert from 'node:assert/strict'
import { test } from 'node:test'
import { USAGE_LOG_MAX } from '../src/shared/limits'
import { addUse, readUseLog, speedChange, summarizeUse, weakAt } from '../src/shared/usageStats'

const DAY = 86_400_000
const now = 100 * DAY

test('the summary averages per model over the last days, busiest first', () => {
  const log = [
    { at: now - DAY, model: 'a', ms: 2000, token: 1000 },
    { at: now - 2 * DAY, model: 'a', ms: 4000, token: 3000 },
    { at: now - 3 * DAY, model: 'b', ms: 1000, token: 0 },
    { at: now - 60 * DAY, model: 'b', ms: 9000, token: 500 }
  ]
  const { rows } = summarizeUse(log, {}, now)
  assert.deepEqual(
    rows.map((row) => [row.model, row.answers, row.seconds, row.token]),
    [
      ['a', 2, 3, 2000],
      ['b', 1, 1, 0]
    ]
  )
})

test('a vote shows even for a model without recent answers', () => {
  const { rows } = summarizeUse([], { old: { good: 2, bad: 1 } }, now)
  assert.deepEqual(rows, [{ model: 'old', answers: 0, seconds: 0, token: 0, good: 2, bad: 1, reasons: {} }])
})

test('the log drops what is too old and what is beyond the limit', () => {
  const old = { at: now - 200 * DAY, model: 'a', ms: 1, token: 1 }
  assert.deepEqual(addUse([old], { at: now, model: 'a', ms: 1, token: 1 }).length, 1)
  const full = Array.from({ length: USAGE_LOG_MAX }, (_, index) => ({ at: now - index, model: 'a', ms: 1, token: 1 }))
  assert.equal(addUse(full, { at: now, model: 'a', ms: 1, token: 1 }).length, USAGE_LOG_MAX)
})

test('a damaged log is cleaned line by line', () => {
  const read = readUseLog([
    { at: 1, model: 'a', ms: 2 },
    null,
    { at: 'x', model: 'a', ms: 2 },
    { at: 3, model: '', ms: 1 }
  ])
  assert.deepEqual(read, [{ at: 1, model: 'a', ms: 2, token: 0 }])
  assert.deepEqual(readUseLog('nope'), [])
})

test('the answers are counted per day, the last day last', () => {
  const day = 86_400_000
  const now = 40 * day
  const { perDay } = summarizeUse(
    [
      { at: now - 100, model: 'a', ms: 1, token: 0 },
      { at: now - 200, model: 'a', ms: 1, token: 0 },
      { at: now - day - 5, model: 'a', ms: 1, token: 0 }
    ],
    {},
    now
  )
  assert.equal(perDay.length, 30)
  assert.equal(perDay[29], 2)
  assert.equal(perDay[28], 1)
})

test('the seconds of this week are compared with the week before only with enough answers in both', () => {
  const now = Date.UTC(2026, 11, 14)
  const day = 86_400_000
  const answers = (from: number, ms: number) =>
    [0, 1, 2].map((index) => ({ at: now - from - index * day, model: 'm', ms, token: 0 }))
  const log = [...answers(day, 14_000), ...answers(8 * day, 9_000)]
  const row = summarizeUse(log, {}, now).rows[0]
  assert.deepEqual(row.week, { now: 14, before: 9 })
  assert.equal(speedChange(row.week!), 'slower')
  assert.equal(speedChange({ now: 10, before: 11 }), null)
  assert.equal(speedChange({ now: 5, before: 9 }), 'faster')
  assert.equal(summarizeUse(answers(day, 14_000), {}, now).rows[0].week, undefined)
})

test('the failures are counted apart from the answers, by kind', () => {
  const log = [
    { at: now - DAY, model: 'a', ms: 2000, token: 100, kind: 'photo' as const },
    { at: now - DAY, model: 'a', ms: 0, token: 0, kind: 'photo' as const, failed: true as const },
    { at: now - DAY, model: 'a', ms: 0, token: 0, failed: true as const },
    { at: now - DAY, model: 'b', ms: 0, token: 0, kind: 'web' as const, failed: true as const }
  ]
  const { rows, perDay } = summarizeUse(log, {}, now)
  const a = rows.find((row) => row.model === 'a')
  assert.equal(a?.answers, 1)
  assert.equal(a?.seconds, 2)
  assert.deepEqual(a?.failures, { total: 2, kinds: { photo: 1 } })
  // A model that only failed still shows, so its errors are not hidden.
  assert.deepEqual(rows.find((row) => row.model === 'b')?.failures, { total: 1, kinds: { web: 1 } })
  assert.equal(
    perDay.reduce((sum, count) => sum + count, 0),
    1
  )
})

test('a model is weak at a kind after repeated failures that outnumber its good answers', () => {
  const entry = (model: string, failed: boolean, kind: 'photo' | 'web' = 'photo') => ({
    at: now - DAY,
    model,
    ms: 0,
    token: 0,
    kind,
    ...(failed ? { failed: true as const } : {})
  })
  const log = [
    entry('a', true),
    entry('a', true),
    entry('b', true),
    entry('b', true),
    entry('b', false),
    entry('b', false)
  ]
  assert.deepEqual(weakAt(log, now), { photo: ['a'] })
  assert.deepEqual(weakAt([entry('a', true)], now), {})
  // Old failures are forgotten.
  assert.deepEqual(
    weakAt(
      log.map((item) => ({ ...item, at: now - 60 * DAY })),
      now
    ),
    {}
  )
})

test('the kind and the failure survive the reading, a strange kind does not', () => {
  const read = readUseLog([
    { at: 1, model: 'a', ms: 2, token: 0, kind: 'photo', failed: true },
    { at: 1, model: 'a', ms: 2, token: 0, kind: 'nonsense', failed: 'yes' }
  ])
  assert.deepEqual(read, [
    { at: 1, model: 'a', ms: 2, token: 0, kind: 'photo', failed: true },
    { at: 1, model: 'a', ms: 2, token: 0 }
  ])
})

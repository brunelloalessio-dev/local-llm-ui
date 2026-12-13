// Checks that date and time given to the model are those of the computer's time zone.
import assert from 'node:assert/strict'
import { mock, test } from 'node:test'
import { timeNow, systemPrompt } from '../src/main/prompts'

// A moment in which day and year differ from one time zone to another.
const INSTANT = Date.parse('2026-12-31T23:30:00Z')

test('date and time are the computer’s, not the Italian ones', (t) => {
  const before = process.env.TZ
  mock.timers.enable({ apis: ['Date'], now: INSTANT })
  t.after(() => {
    mock.timers.reset()
    if (before === undefined) delete process.env.TZ
    else process.env.TZ = before
  })

  for (const [zone, date, time, year] of [
    ['America/New_York', 'giovedì 31/12/2026', '18:30', 2026],
    ['Asia/Tokyo', 'venerdì 01/01/2027', '08:30', 2027],
    ['Europe/Rome', 'venerdì 01/01/2027', '00:30', 2027]
  ] as const) {
    process.env.TZ = zone
    assert.equal(timeNow(), time, zone)
    const prompt = systemPrompt('chat', true)
    assert.ok(prompt.includes(`Oggi è ${date} (${zone}). `), zone)
    assert.ok(prompt.includes(`oppure con ${year} se serve`), zone)
    // The time stays out of the system prompt: it goes at the end of the message.
    assert.ok(!prompt.includes(time), zone)
  }
})

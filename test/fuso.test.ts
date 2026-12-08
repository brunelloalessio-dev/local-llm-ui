// Checks that date and time given to the model are those of the computer's time zone.
import assert from 'node:assert/strict'
import { mock, test } from 'node:test'
import { oraAdesso, systemPrompt } from '../src/main/prompts'

// A moment in which day and year differ from one time zone to another.
const ISTANTE = Date.parse('2026-12-31T23:30:00Z')

test('data e ora sono quelle del computer, non quelle italiane', (t) => {
  const prima = process.env.TZ
  mock.timers.enable({ apis: ['Date'], now: ISTANTE })
  t.after(() => {
    mock.timers.reset()
    if (prima === undefined) delete process.env.TZ
    else process.env.TZ = prima
  })

  for (const [fuso, data, ora, anno] of [
    ['America/New_York', '31/12/2026', '18:30', 2026],
    ['Asia/Tokyo', '01/01/2027', '08:30', 2027],
    ['Europe/Rome', '01/01/2027', '00:30', 2027]
  ] as const) {
    process.env.TZ = fuso
    assert.equal(oraAdesso(), ora, fuso)
    const prompt = systemPrompt('chat', true)
    assert.ok(prompt.includes(`Oggi è ${data} (${fuso}). `), fuso)
    assert.ok(prompt.includes(`oppure con ${anno} se serve`), fuso)
    // The time stays out of the system prompt: it goes at the end of the message.
    assert.ok(!prompt.includes(ora), fuso)
  }
})

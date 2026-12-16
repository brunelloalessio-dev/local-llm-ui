import assert from 'node:assert/strict'
import { test } from 'node:test'
import { promptWeight } from './promptWeight'

/**
 * The most characters the instructions and the tools may take before the first message (`npm run peso-prompt`).
 * ! It can only go down: a shorter prompt lowers it in the same commit, a longer one needs a better reason
 * ! than «one more sentence». Measured on 17/12/2026 with the tool list of the trial: 27,744. It went up on
 * ! the same day for the new exact operations (numbers in letters, text counts, tax code birth date,
 * ! time zones, spans of hours, loans), each one a sentence of description and one example; the lighter
 * ! descriptions of the same day bring it below the first measure again.
 */
const CEILING_CHARS = 29_885

test('the instructions and the tools stay under their ceiling, which only goes down', () => {
  const { total, tools } = promptWeight()
  assert.ok(total.chars <= CEILING_CHARS, `${total.chars} characters, above the ceiling of ${CEILING_CHARS}`)
  // A ceiling much higher than the real weight lets a long prompt hide in the gap: it is lowered with it.
  // Measured on a Mac: elsewhere the reminders tool is missing and the gap is wider.
  if (process.platform === 'darwin')
    assert.ok(CEILING_CHARS - total.chars < 400, `${total.chars} characters: lower CEILING_CHARS to ${total.chars}`)
  assert.ok(tools.length >= 20)
})

import assert from 'node:assert/strict'
import { test } from 'node:test'
import { promptWeight } from './promptWeight'

/**
 * The most characters the instructions and the tools may take before the first message (`npm run peso-prompt`),
 * in a chat with Web on inside a project, and in a chat with Web off that offers scripts and file changes.
 * ! They can only go down: a shorter prompt lowers them in the same commit, a longer one needs a better reason
 * ! than «one more sentence». Measured on 17/12/2026 with the tool list of the trial: 27,744. They went up the
 * ! same day for the new exact operations (numbers in letters, text counts, tax code birth date, time zones,
 * ! spans of hours, loans), each one a sentence of description and one example; the lighter descriptions of
 * ! the same day (what a description repeats from the instructions, said once) bring them to 26,848 and
 * ! 25,890, below the first measure, with the new operations in.
 */
const CEILING_CHARS = { project: 26_848, work: 26_197 }

test('the instructions and the tools stay under their ceiling, which only goes down', () => {
  for (const setup of ['project', 'work'] as const) {
    const { total, tools } = promptWeight(setup)
    assert.ok(total.chars <= CEILING_CHARS[setup], `${setup}: ${total.chars} characters, above ${CEILING_CHARS[setup]}`)
    // A ceiling much higher than the real weight lets a long prompt hide in the gap: it is lowered with it.
    // Measured on a Mac: elsewhere the reminders tool is missing and the gap is wider.
    if (process.platform === 'darwin')
      assert.ok(CEILING_CHARS[setup] - total.chars < 400, `${setup}: ${total.chars} characters: lower the ceiling`)
    assert.ok(tools.length >= 20)
  }
})

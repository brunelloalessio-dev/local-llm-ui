// What the model is asked about the language of its answer (`main/prompts.ts`).
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { NUDGE, NUDGE_NO_WEB, NO_SEARCH_NOTICE, systemPrompt } from '../src/main/prompts'
import { MODES } from '../src/shared/types'

test('every set of instructions asks for the language of the person writing, never for Italian', () => {
  for (const mode of MODES) {
    const prompt = systemPrompt(mode.id, true)
    assert.match(prompt, /in the language (the user writes in|of the request)/)
    assert.doesNotMatch(prompt, /(Lavori|Scrivi|query brevi) in italiano/)
  }
  // The automatic follow-ups are in Italian: they must not drag the answer there.
  for (const notice of [NUDGE, NUDGE_NO_WEB, NO_SEARCH_NOTICE]) assert.match(notice, /non in quella di questo avviso/)
})

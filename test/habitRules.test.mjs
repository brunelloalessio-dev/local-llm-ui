// Checks the habit warnings (`scripts/habitRules.mjs`): they fire on new code and the baseline stays true.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { codeLines, sourcesOf, warnings } from '../scripts/guardrails.mjs'
import { BASELINE, habitCounts, habitWarnings } from '../scripts/habitRules.mjs'

const COMPONENT = 'src/renderer/src/components/chat/New.tsx'

test('the baseline is what the code does today, so it can only shrink', () => {
  const root = fileURLToPath(new URL('..', import.meta.url))
  const real = {}
  for (const [file, source] of Object.entries(sourcesOf(root))) {
    const counts = habitCounts(file, codeLines(source, file))
    if (Object.keys(counts).length) real[file] = counts
  }
  assert.deepEqual(BASELINE, real)
})

test('the repository raises no habit warning', () => {
  const root = fileURLToPath(new URL('..', import.meta.url))
  const found = Object.entries(sourcesOf(root)).flatMap(([file, source]) =>
    habitWarnings(file, codeLines(source, file))
  )
  assert.deepEqual(found, [])
})

test('a pill button written by hand warns, a round marker or the btn classes do not', () => {
  const pill = '<button className="rounded-full border border-white/20 px-3 text-sm">x</button>'
  assert.equal(habitWarnings(COMPONENT, [pill], {}).length, 1)
  assert.equal(warnings(COMPONENT, pill).length, 1)
  assert.deepEqual(
    habitWarnings(COMPONENT, ['<span className="size-6 rounded-full border-2 border-white/20" />'], {}),
    []
  )
  assert.deepEqual(habitWarnings(COMPONENT, ['<button className="btn btn-outline">x</button>'], {}), [])
  assert.deepEqual(habitWarnings('src/main/a.ts', [pill], {}), [])
})

test('old lines pass, a new one warns', () => {
  const pill = '<button className="rounded-full border border-white/20">x</button>'
  const baseline = { [COMPONENT]: { pill: 1 } }
  assert.deepEqual(habitWarnings(COMPONENT, [pill], baseline), [])
  assert.equal(habitWarnings(COMPONENT, [pill, pill], baseline).length, 1)
})

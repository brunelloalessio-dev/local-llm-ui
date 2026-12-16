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

test('a numeric limit written in a file warns, limits.ts and plain constants do not', () => {
  const found = (line, file = 'src/main/a.ts') => habitWarnings(file, [line], {}).length
  assert.equal(found('const PATHS_MAX = 8'), 1)
  assert.equal(found('export const TEMP_MIN_AGE_MS = 10 * 60_000'), 1)
  assert.equal(found('const NEWS_MAX_EDITIONS = 5'), 1)
  assert.equal(found('const READING_LIMIT: number = 600'), 1)
  assert.equal(found('const PATHS_MAX = 8', 'src/shared/limits.ts'), 0)
  assert.equal(found('const DAY_MINUTES = 24 * 60'), 0)
  assert.equal(found('const MAX_LINES = limits.lines'), 0)
  assert.equal(found('const FILE_MAX = LIMITS.file'), 0)
})

test('typeof x === string warns in main and shared, validate.ts and the interface do not', () => {
  const found = (line, file = 'src/main/a.ts') => habitWarnings(file, [line], {}).length
  assert.equal(found("if (typeof value === 'string') return value"), 1)
  assert.equal(found("if (typeof body.name !== 'string') return null", 'src/shared/b.ts'), 1)
  assert.equal(found("typeof value === 'string'", 'src/shared/validate.ts'), 0)
  assert.equal(found("typeof value === 'string'", 'src/renderer/src/a.ts'), 0)
  assert.equal(found("typeof value === 'number'"), 0)
})

test('Italian text written in a component warns, lingue/ and translated labels do not', () => {
  const found = (line, file = COMPONENT) => habitWarnings(file, [line], {}).length
  assert.equal(found('<p className="text-xs">Non ci sono chat</p>'), 1)
  assert.equal(found('<button type="button">Più tardi</button>'), 1)
  assert.equal(found('<p>{labels.empty}</p>'), 0)
  assert.equal(found('<p>Ollama</p>'), 0)
  assert.equal(found('<p>Non ci sono chat</p>', 'src/shared/lingue/it/chat.ts'), 0)
  assert.equal(found('<p>Non ci sono chat</p>', 'src/renderer/src/language.ts'), 0)
})

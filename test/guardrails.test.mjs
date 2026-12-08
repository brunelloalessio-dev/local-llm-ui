import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { after, test } from 'node:test'
import { fileURLToPath } from 'node:url'
import {
  checkRepository,
  componentsIn,
  countLines,
  EXCEPTIONS,
  isGuarded,
  MAX_LINES,
  measure,
  staleExceptions,
  violations
} from '../scripts/guardrails.mjs'

// What was already broken when the rules arrived. Lower or delete entries here as files get fixed;
// never add one or raise a number.
const CEILING = {
  'src/main/chat.ts': { lines: 671 },
  'src/main/store.ts': { lines: 673 },
  'src/renderer/src/App.tsx': { lines: 1087 },
  'src/renderer/src/components/Accesso.tsx': { components: 2 },
  'src/renderer/src/components/AutomazioniFoglio.tsx': { components: 3 },
  'src/renderer/src/components/ChatPane.tsx': { lines: 1218, components: 13 },
  'src/renderer/src/components/CodiceQR.tsx': { components: 2 },
  'src/renderer/src/components/Composer.tsx': { lines: 468, components: 3 },
  'src/renderer/src/components/LuceNuovaChat.tsx': { components: 2 },
  'src/renderer/src/components/MarkdownView.tsx': { components: 2 },
  'src/renderer/src/components/Preparazione.tsx': { components: 2 },
  'src/renderer/src/components/Scadenze.tsx': { components: 2 },
  'src/renderer/src/components/SettingsModal.tsx': { lines: 740, components: 7 },
  'src/renderer/src/components/Sidebar.tsx': { lines: 493 },
  'src/renderer/src/components/Telefono.tsx': { components: 3 },
  'src/renderer/src/index.css': { lines: 779 },
  'src/renderer/src/main.tsx': { name: 'Root' }
}

const long = (lines) => 'x\n'.repeat(lines)

test('the repository respects the rules', () => {
  assert.deepEqual(checkRepository(fileURLToPath(new URL('..', import.meta.url))), [])
})

test('the exceptions can only get shorter', () => {
  for (const [file, allowed] of Object.entries(EXCEPTIONS)) {
    assert.ok(file in CEILING, `new exception: ${file}`)
    for (const [rule, value] of Object.entries(allowed)) {
      if (rule === 'name') assert.equal(value, CEILING[file].name, `new exception: ${file}`)
      else assert.ok(value <= CEILING[file][rule], `bigger exception: ${file} ${rule}`)
    }
  }
})

test('lines are counted like wc, and the limit is included', () => {
  assert.equal(countLines(''), 0)
  assert.equal(countLines('a\n'), 1)
  assert.equal(countLines('a\r\nb'), 2)
  assert.deepEqual(measure('src/a.ts', long(MAX_LINES)), {})
  assert.deepEqual(measure('src/a.ts', long(MAX_LINES + 1)), { lines: MAX_LINES + 1 })
})

test('components are found in every usual form, and constants are not', () => {
  const source = [
    'const URL_RE = /x/',
    'const SCHEDE = ["a"]',
    "export const Colors = { red: 'r' }",
    'export function First() {}',
    'export default function Second() {}',
    'const Third = () => null',
    'export const Fourth = memo(function Fourth() {})',
    'export class Fifth extends Component {}',
    'const Sixth: FC<Props> = props => null',
    'function helper() {}'
  ].join('\r\n')
  assert.deepEqual(componentsIn(source).sort(), ['Fifth', 'First', 'Fourth', 'Second', 'Sixth', 'Third'])
})

test('one component per .tsx file, named like the file', () => {
  assert.deepEqual(measure('src/Flag.tsx', 'export function Flag() {}'), {})
  assert.deepEqual(measure('src/flag.tsx', 'export function Flag() {}'), { name: 'Flag' })
  assert.deepEqual(measure('src/Flag.tsx', 'function Flag() {}\nfunction Menu() {}'), { components: 2 })
  assert.deepEqual(measure('src/types.ts', 'class One {}\nclass Two {}'), {})
})

test('an exception covers what was there, not what gets worse', () => {
  const exceptions = { 'src/a.ts': { lines: 500 } }
  assert.deepEqual(violations('src/a.ts', long(500), exceptions), [])
  assert.equal(violations('src/a.ts', long(501), exceptions).length, 1)
  assert.deepEqual(staleExceptions({ 'src/a.ts': long(500) }, exceptions), [])
  assert.match(staleExceptions({ 'src/a.ts': long(480) }, exceptions)[0], /480/)
  assert.match(staleExceptions({ 'src/a.ts': long(10) }, exceptions)[0], /togli/)
  assert.match(staleExceptions({}, exceptions)[0], /togli/)
})

test('only code is guarded, with both kinds of slashes', () => {
  for (const file of ['src/renderer/src/index.css', 'python\\strumenti.py', '.claude/hooks/guardrails.mjs', 'vite.web.config.ts']) {
    assert.ok(isGuarded(file), file)
  }
  for (const file of ['README.md', 'package-lock.json', 'out/main/index.js', 'piano/a.ts', 'src/node_modules/a.js']) {
    assert.ok(!isGuarded(file), file)
  }
})

// The hook is run for real: a hook that silently checks nothing looks exactly like a passing one.
const project = mkdtempSync(join(tmpdir(), 'lume-guardrails-'))
after(() => rmSync(project, { recursive: true, force: true }))
mkdirSync(join(project, 'scripts'))
mkdirSync(join(project, 'src'))
writeFileSync(
  join(project, 'scripts', 'guardrails.mjs'),
  `export * from ${JSON.stringify(new URL('../scripts/guardrails.mjs', import.meta.url).href)}\n`
)

function hook(input) {
  const path = fileURLToPath(new URL('../.claude/hooks/guardrails.mjs', import.meta.url))
  return spawnSync(process.execPath, [path], { input, encoding: 'utf8' })
}
const written = (name, content) => {
  const file_path = join(project, 'src', name)
  writeFileSync(file_path, content)
  return JSON.stringify({ tool_input: { file_path } })
}

test('the hook blocks a file that is too long and lets a short one pass', () => {
  const blocked = hook(written('long.ts', long(MAX_LINES + 1)))
  assert.equal(blocked.status, 2)
  assert.match(blocked.stderr, /src\/long\.ts/)
  assert.equal(hook(written('short.ts', long(3))).status, 0)
})

test('the hook never stops the work because of its own input', () => {
  for (const input of ['', 'not json', '{}', JSON.stringify({ tool_input: { file_path: '/nowhere/a.ts' } })]) {
    assert.equal(hook(input).status, 0, input)
  }
})

// Checks the file rules (`scripts/guardrails.mjs`) and the Claude Code hook that applies them.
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
  codeLines,
  EXCEPTIONS,
  hookParamsIn,
  isGuarded,
  longFunctions,
  MAX_LINES,
  measure,
  propsIn,
  staleExceptions,
  violations,
  warnings
} from '../scripts/guardrails.mjs'

// What was already broken when each rule arrived. Everything has been fixed since: it stays empty.
const CEILING = {}

/** A source with this many lines of code, plus a comment line. */
const long = (lines) => '// not counted\n' + 'x\n'.repeat(lines)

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

test('blank lines count, a final newline does not, and the limit is included', () => {
  assert.equal(codeLines('', 'a.ts').length, 0)
  assert.equal(codeLines('a\n', 'a.ts').length, 1)
  assert.equal(codeLines('a\r\n\r\nb', 'a.ts').length, 3)
  assert.deepEqual(measure('src/a.ts', long(MAX_LINES)), {})
  assert.deepEqual(measure('src/a.ts', long(MAX_LINES + 1)), { lines: MAX_LINES + 1 })
})

/** How many lines count in a file made of these lines. */
const count = (file, ...lines) => codeLines(lines.join('\n'), file).length

test('comment lines do not count, code next to a comment does', () => {
  assert.equal(count('a.ts', '// one', '/**', ' * @param a', ' */', 'a() // why', '/* x */ b()'), 2)
  assert.equal(count('a.tsx', '{/* one */}', '{/* two', '   three */}', '<div />'), 1)
  assert.equal(count('a.css', '/* one', ' two */', '.a {}'), 1)
  assert.equal(count('a.html', '<!-- one', 'two -->', '<p></p>'), 1)
  assert.equal(count('a.py', '# one', 'def f():', '    """Two', '', '    lines."""', '    return 1'), 2)
})

test('a mark inside a string does not hide the code after it', () => {
  assert.equal(count('a.ts', "const type = 'image/*'", 'a()', 'b()'), 3)
  assert.equal(count('a.py', 'text = """', '# not a comment', '"""', 'a()'), 4)
  assert.equal(count('a.py', '#!/usr/bin/env python3'), 1)
})

test('a component named in a comment is not a component', () => {
  assert.deepEqual(measure('src/Flag.tsx', '/*\nfunction Menu() {}\n*/\nexport function Flag() {}'), {})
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

test('the props of a component are counted, whatever they hold', () => {
  assert.equal(propsIn('function Flag() {}'), 0)
  assert.equal(propsIn('export function Flag({ a, b }: { a: A; b: B }) {}'), 2)
  assert.equal(
    propsIn("function Flag({\n  a = [1, 2],\n  b: { c, d }, // e, f\n  g = 'h, i',\n  ...rest\n}: Props) {}"),
    4
  )
  assert.equal(propsIn('export const Flag = memo(function Flag({ a, b, c, d }: Props) {})'), 4)
  assert.equal(propsIn('const Flag = ({ a, }: Props) => null'), 1)
  for (const start of [
    'function List<T>(',
    'const Flag: FC<P> = (',
    'export default memo(function Flag(',
    'export default function (',
    'const Flag = function (',
    'export const Flag = forwardRef(('
  ]) {
    assert.equal(propsIn(`${start}{ a, b }: P) {}`), 2, start)
  }
  assert.equal(propsIn("function Flag({ a /* x, y, it's */, b }: P) {}"), 2)
  assert.equal(propsIn('function useFlag({ a, b, c, d }: Options) {}'), 0)
  assert.deepEqual(measure('src/Flag.tsx', 'export function Flag({ a, b, c }: Props) {}'), {})
  assert.deepEqual(measure('src/Flag.tsx', 'export function Flag({ a, b, c, d }: Props) {}'), { props: 4 })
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
  for (const file of [
    'src/renderer/src/index.css',
    'python\\search_tools.py',
    '.claude/hooks/guardrails.mjs',
    'vite.web.config.ts'
  ]) {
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

/** Runs the hook as Claude Code does, with the given text on stdin. */
function hook(input) {
  const path = fileURLToPath(new URL('../.claude/hooks/guardrails.mjs', import.meta.url))
  return spawnSync(process.execPath, [path], { input, encoding: 'utf8' })
}
/** Writes a file in the fake project and returns what the hook would receive for it. */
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

test('a file with more than eight useState calls is flagged', () => {
  const many = (count) => Array.from({ length: count }, (_, i) => `const [a${i}, setA${i}] = useState(0)`).join('\n')
  assert.equal(measure('src/renderer/src/Many.ts', many(8)).states, undefined)
  assert.equal(measure('src/renderer/src/Many.ts', many(9)).states, 9)
})

test('the parameters of a hook are counted, an unpacked object by its names', () => {
  assert.equal(hookParamsIn('function useFlag() {}'), 0)
  assert.equal(hookParamsIn('export function useFlag(a, b, c) {}'), 3)
  assert.equal(hookParamsIn('export function useFlag({ a, b, c, d }: Options) {}'), 4)
  assert.equal(hookParamsIn('export const useFlag = (a: A, b: B = [1, 2]) => 0'), 2)
  assert.equal(hookParamsIn('function Flag(a, b, c) {}'), 0)
  const many = (count) => `function useMany(${Array.from({ length: count }, (_, i) => `p${i}`).join(', ')}) {}`
  assert.equal(measure('src/renderer/src/useMany.ts', many(8)).hookParams, undefined)
  assert.equal(measure('src/renderer/src/useMany.ts', many(9)).hookParams, 9)
})

test('a function over eighty code lines is a warning, not an error', () => {
  const body = (count) => Array.from({ length: count }, (_, i) => `  run(${i})`).join('\n')
  const source = (count) => `function long() {\n${body(count)}\n}\n`
  assert.deepEqual(longFunctions(source(80)), [])
  assert.equal(longFunctions(source(81)).length, 1)
  assert.deepEqual(measure('src/main/long.ts', source(200)), {})
  assert.equal(warnings('src/main/long.ts', source(200)).length, 1)
  assert.deepEqual(warnings('test/long.test.ts', source(200)), [])
  // A brace inside a string does not close the function early.
  assert.equal(longFunctions(`function f() {\n  const s = '}'\n${body(85)}\n}\n`).length, 1)
})

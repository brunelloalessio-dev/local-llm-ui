// Checks the repository map of the Coding mode: the declarations read from TypeScript, JavaScript and
// Python, the ranking by use, the budget, and the cache that follows git. Fake repositories in a
// temporary folder, never a real one.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, realpathSync, rmSync, symlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { after, test } from 'node:test'
import { identifiersOf, moduleName, rankSymbols, renderMap, symbolsOf } from '../src/shared/repoMap'
import { repoMap } from '../src/main/coding/repoMap'
import { REPO_MAP_CHARS } from '../src/shared/limits'

const root = realpathSync(mkdtempSync(join(tmpdir(), 'lume-map-')))
after(() => rmSync(root, { recursive: true, force: true }))

/** The names of the declarations of a file, members as `.name`. */
const names = (file: string, text: string) =>
  symbolsOf(file, text).map((item) => (item.member ? `.${item.name}` : item.name))

test('TypeScript: functions, classes and their methods, exported types and constants', () => {
  const text = [
    "import { x } from './x'",
    'export async function load(path: string): Promise<string> {',
    '  if (path) return x(path)',
    '}',
    'function helper<T>(value: T) {}',
    'export default class Store extends Base {',
    '  private items = new Map()',
    '  constructor(readonly name: string) {',
    '    super()',
    '    run(name)',
    '  }',
    '  static async open(file: string): Promise<Store> {',
    '    if (file) return new Store(file)',
    '  }',
    '}',
    'export interface Options { strict: boolean }',
    "export type Mode = 'a' | 'b'",
    'export const LIMIT = 4',
    'export const pick = (list: string[]) => list[0]',
    'const local = 1'
  ].join('\n')
  assert.deepEqual(names('src/store.ts', text), [
    'load',
    'helper',
    'Store',
    '.constructor',
    '.open',
    'Options',
    'Mode',
    'LIMIT',
    'pick'
  ])
  const load = symbolsOf('src/store.ts', text)[0]
  assert.equal(load.signature, 'export async function load(path: string): Promise<string>')
  assert.equal(load.line, 2)
})

test('JavaScript with CommonJS, and files that are not code give nothing', () => {
  const text = 'function a() {}\nexports.b = function () {}\nmodule.exports.c = 3\nclass D {}\n'
  assert.deepEqual(names('lib/x.cjs', text), ['a', 'b', 'c', 'D'])
  assert.deepEqual(names('README.md', 'function a() {}'), [])
})

test('Python: functions, classes and their public methods', () => {
  const text = [
    'import os',
    'def search(query: str, limit: int = 5) -> list:',
    '    return []',
    'class Reader(Base):',
    '    """Reads pages."""',
    '    def __init__(self, url):',
    '        def inner():',
    '            pass',
    '    def _private(self):',
    '        pass',
    '    async def fetch(self) -> str:',
    '        pass',
    'async def main():',
    '    pass'
  ].join('\n')
  assert.deepEqual(names('tools/search.py', text), ['search', 'Reader', '.__init__', '.fetch', 'main'])
  assert.equal(symbolsOf('tools/search.py', text)[0].signature, 'def search(query: str, limit: int = 5) -> list:')
})

test('the name of a module, and the modules a file imports', () => {
  assert.equal(moduleName('src/coding/index.ts'), 'coding')
  assert.equal(moduleName('tools/__init__.py'), 'tools')
  assert.equal(moduleName('../shared/repoMap'), 'repoMap')
  assert.equal(moduleName('./coding'), 'coding')
  const script = identifiersOf(
    "import { a } from '../shared/limits'\nimport x from './coding/index.js'\nconst y = require('./old')\nawait import('./later')"
  )
  for (const name of ['@limits', '@coding', '@old', '@later', 'a', 'y']) assert.ok(script.has(name), name)
  const python = identifiersOf('from tools.search import clean, run\nfrom . import reader\nimport os.path, json as j\n')
  for (const name of ['@search', '@reader', '@path', '@json', 'clean']) assert.ok(python.has(name), name)
})

test('the most used declarations come first and the budget is kept', () => {
  const files: Record<string, string> = {
    'src/core.ts': 'export function used() {}\nexport function lonely() {}\nfunction hidden() {}\n',
    'src/a.ts': "import { used, hidden } from './core'\nused()\n",
    'src/b.ts': "import { used } from './core'\n",
    'src/c.ts': "export function other() {}\nimport { lonely } from './core'\n",
    // Names `used` but does not import the module: another `used`, not this one.
    'src/d.ts': "import { core } from './other'\nconst used = core\n"
  }
  const symbols = Object.entries(files).flatMap(([file, text]) => symbolsOf(file, text))
  const words = new Map(Object.entries(files).map(([file, text]) => [file, identifiersOf(text)]))
  const ranked = rankSymbols(symbols, words)
  assert.deepEqual(
    ranked.map((item) => [item.name, item.refs]),
    [
      ['used', 2],
      ['lonely', 1],
      ['other', 0],
      ['hidden', 0]
    ]
  )
  const all = renderMap(ranked, 10_000)
  assert.match(all, /tutte le 4 definizioni/)
  // Inside a file the declarations keep the file's order.
  assert.ok(all.indexOf('used()') < all.indexOf('lonely()'))
  const small = renderMap(ranked, 40)
  assert.match(small, /1 definizioni più usate su 4/)
  assert.match(small, /used/)
  assert.doesNotMatch(small, /other/)
  assert.match(renderMap(ranked, 10_000, 'src/nowhere'), /Nessuna funzione/)
})

/**
 * A git repository with a few source files, one commit.
 *
 * @param name - its folder name
 * @returns its path
 */
function makeRepo(name: string): string {
  const repo = join(root, name)
  mkdirSync(join(repo, 'src'), { recursive: true })
  mkdirSync(join(repo, 'dist'), { recursive: true })
  const run = (...args: string[]) => execFileSync('git', args, { cwd: repo, stdio: 'ignore' })
  run('init', '-q', '-b', 'main')
  run('config', 'user.email', 'prova@example.com')
  run('config', 'user.name', 'Prova')
  writeFileSync(join(repo, 'src', 'main.ts'), "import { add } from './math'\nexport function start() { add(1, 2) }\n")
  writeFileSync(join(repo, 'src', 'math.ts'), 'export function add(a: number, b: number) {\n  return a + b\n}\n')
  writeFileSync(join(repo, 'dist', 'bundle.js'), 'function built() {}\n')
  writeFileSync(join(repo, 'tool.py'), 'def clean(path):\n    pass\n')
  run('add', '-A')
  run('commit', '-qm', 'first')
  return repo
}

test('the map of a real git repository, read again when git shows a change', async () => {
  const repo = makeRepo('cached')
  const first = await repoMap(repo)
  assert.match(first, /src\/math\.ts\n {2}export function add\(a: number, b: number\)/)
  assert.match(first, /tool\.py\n {2}def clean\(path\):/)
  assert.doesNotMatch(first, /built/)
  assert.ok(first.length <= REPO_MAP_CHARS + 200)
  // `add` is used by main.ts: it comes before `start`, which nobody uses.
  assert.ok(first.indexOf('add(') < first.indexOf('start('))
  writeFileSync(
    join(repo, 'src', 'math.ts'),
    'export function add(a: number, b: number) {}\nexport function sub() {}\n'
  )
  assert.match(await repoMap(repo), /sub\(\)/)
  // Edited again while still «modified»: the size changes, so it is read again.
  writeFileSync(join(repo, 'src', 'math.ts'), 'export function add() {}\nexport function subtractNumbers() {}\n')
  assert.match(await repoMap(repo), /subtractNumbers/)
  writeFileSync(join(repo, 'src', 'new.ts'), 'export function fresh() {}\n')
  assert.match(await repoMap(repo), /fresh/)
  assert.doesNotMatch(await repoMap(repo, 'src'), /tool\.py/)
})

test('a link that points outside the repository is not read', async () => {
  const outside = join(root, 'secret.ts')
  writeFileSync(outside, 'export function secretThing() {}\n')
  const repo = makeRepo('linked')
  symlinkSync(outside, join(repo, 'src', 'linked.ts'))
  assert.doesNotMatch(await repoMap(repo), /secretThing/)
})

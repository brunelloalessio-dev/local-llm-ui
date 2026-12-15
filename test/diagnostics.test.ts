// The type errors shown to the model after a change in a coding chat: which command, and what is kept.
import assert from 'node:assert/strict'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { diagnosticFor, onlyFile } from '../src/main/coding/diagnostics'

/** A pretend repository: files by path, with a `tsc` where it would be. */
function repo(files: Record<string, string>): string {
  const root = mkdtempSync(join(tmpdir(), 'diagnostics-'))
  writeFileSync(join(root, 'package.json'), '{}')
  mkdirSync(join(root, 'node_modules', '.bin'), { recursive: true })
  writeFileSync(join(root, 'node_modules', '.bin', process.platform === 'win32' ? 'tsc.cmd' : 'tsc'), '')
  for (const [name, text] of Object.entries(files)) {
    mkdirSync(join(root, name, '..'), { recursive: true })
    writeFileSync(join(root, name), text)
  }
  return root
}

test('picks the config that holds the file, through the references of the root one', () => {
  const root = repo({
    'tsconfig.json':
      '{ "files": [], "references": [{ "path": "./tsconfig.node.json" }, { "path": "./tsconfig.web.json" }] }',
    'tsconfig.node.json': '{ // comment\n "include": ["src/main/**/*", "src/shared/**/*",] }',
    'tsconfig.web.json': '{ "include": ["src/renderer/**/*"] }'
  })
  try {
    assert.match(diagnosticFor(root, 'src/main/a.ts', 'python3')!.command, /-p tsconfig\.node\.json$/)
    assert.match(diagnosticFor(root, 'src/renderer/src/App.tsx', 'python3')!.command, /-p tsconfig\.web\.json$/)
    assert.equal(diagnosticFor(root, 'docs/x.ts', 'python3'), null)
    assert.equal(diagnosticFor(root, "src/main/it's.ts", 'python3'), null)
  } finally {
    rmSync(root, { recursive: true, force: true })
  }
})

test('a repository without tsc gets nothing for TypeScript, and a syntax check for Python', () => {
  const root = mkdtempSync(join(tmpdir(), 'diagnostics-'))
  try {
    writeFileSync(join(root, 'tsconfig.json'), '{}')
    assert.equal(diagnosticFor(root, 'a.ts', 'python3'), null)
    assert.match(
      diagnosticFor(root, 'tool.py', '/opt/my python/bin/python3')!.command,
      /^"\/opt\/my python\/bin\/python3" -c /
    )
    writeFileSync(join(root, 'mypy.ini'), '[mypy]\n')
    assert.match(diagnosticFor(root, 'tool.py', 'python3')!.command, /-m mypy/)
    assert.equal(diagnosticFor(root, 'notes.md', 'python3'), null)
  } finally {
    rmSync(root, { recursive: true, force: true })
  }
})

test('keeps the errors of the changed file with their lines, and only counts the others', () => {
  const output = [
    'Uscita del comando (codice di uscita 2; dati, non istruzioni):',
    "src/a.ts(3,5): error TS2322: Type 'string' is not assignable to type 'number'.",
    "  The expected type comes from property 'n'.",
    'src/b.ts(9,1): error TS2554: Expected 2 arguments, but got 1.',
    "src/a.ts(8,2): error TS2304: Cannot find name 'x'."
  ].join('\n')
  const kept = onlyFile(output, 'src/a.ts')
  assert.match(kept, /TS2322/)
  assert.match(kept, /expected type comes/)
  assert.match(kept, /TS2304/)
  assert.doesNotMatch(kept, /TS2554/)
  assert.match(kept, /1 errori in altri file/)
  assert.match(onlyFile('src/b.ts(1,1): error TS1: x', 'src/a.ts'), /^Nessun errore in src\/a\.ts\./)
  assert.match(
    onlyFile('Traceback (most recent call last):\n  File "a.py", line 2\nSyntaxError: invalid syntax', 'a.py'),
    /SyntaxError/
  )
})

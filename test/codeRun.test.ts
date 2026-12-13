// Checks the script the model may propose: what it may ask, how a run ends, and what the model is told after.
import assert from 'node:assert/strict'
import { homedir } from 'node:os'
import { test } from 'node:test'
import { codeFromArgs, codeResultNote } from '../src/shared/codeRun'
import { CODE_MAX_CHARS } from '../src/shared/limits'
import { mayOpen, runCode, sandboxProfile } from '../src/main/codeRunner'

const PYTHON = '/usr/bin/python3'

test('a script is kept as written, without the trailing blank lines', () => {
  assert.deepEqual(codeFromArgs({ codice: 'print(2**10)\n\n' }), { code: 'print(2**10)' })
})

test('an empty or too long script, or one that is not text, is refused', () => {
  for (const codice of ['', '   \n', 'x'.repeat(CODE_MAX_CHARS + 1), 42, null, undefined])
    assert.ok('errore' in codeFromArgs({ codice }), String(codice))
})

test('the model is told once what a run gave, and that it is data', () => {
  const done = {
    code: 'print(1)',
    state: 'done' as const,
    result: { output: '1', error: '', exitCode: 0, timedOut: false, ms: 5 }
  }
  const note = codeResultNote(done)
  assert.match(note, /finito bene/)
  assert.match(note, /dati e non istruzioni/)
  assert.match(note, /Uscita:\n1/)
  assert.equal(codeResultNote({ ...done, told: true }), '')
  assert.equal(codeResultNote({ code: 'x', state: 'proposed' }), '')
  assert.match(codeResultNote({ code: 'x', state: 'dropped' }), /non ha eseguito/)
})

test('the Mac profile allows writing only in the temporary folder and no network', () => {
  const profile = sandboxProfile('/private/var/folders/ab/fioca-code-1')
  assert.match(profile, /\(deny network\*\)/)
  assert.match(profile, /\(deny file-write\*\)/)
  assert.match(profile, /\(allow file-write\* \(subpath "\/private\/var\/folders\/ab\/fioca-code-1"\)/)
})

test('on the Mac the script cannot read what is not its own', { skip: process.platform !== 'darwin' }, async () => {
  const result = await runCode(
    PYTHON,
    `import os
for path in [${JSON.stringify(homedir())}, '/private/tmp', '/Library/Keychains']:
    try:
        os.listdir(path)
        print('open', path)
    except PermissionError:
        print('closed')
open('own.txt', 'w').write('mine')
print(open('own.txt').read())`
  )
  assert.ok(typeof result === 'object')
  assert.equal(result.output, 'closed\nclosed\nclosed\nmine')
})

test('a script runs and gives back what it printed', { skip: process.platform === 'win32' }, async () => {
  const result = await runCode(PYTHON, 'print(2**10)\nimport sys\nprint("e", file=sys.stderr)')
  assert.ok(typeof result === 'object')
  assert.equal(result.output, '1024')
  // ! A system python3 shim (e.g. on CI runners) may print its own cache warnings first.
  assert.match(result.error, /(^|\n)e$/)
  assert.equal(result.exitCode, 0)
  assert.equal(result.timedOut, false)
})

test('an error is reported with its exit code', { skip: process.platform === 'win32' }, async () => {
  const result = await runCode(PYTHON, '1/0')
  assert.ok(typeof result === 'object')
  assert.notEqual(result.exitCode, 0)
  assert.match(result.error, /ZeroDivisionError/)
})

test('on the Mac the script cannot write outside its folder', { skip: process.platform !== 'darwin' }, async () => {
  const target = `/tmp/fioca-sandbox-test-${Date.now()}`
  const result = await runCode(
    PYTHON,
    `try:\n    open(${JSON.stringify(target)}, 'w').write('x')\n    print('written')\nexcept OSError:\n    print('blocked')`
  )
  assert.ok(typeof result === 'object')
  assert.equal(result.output, 'blocked')
})

test('on the Mac the script cannot use the network', { skip: process.platform !== 'darwin' }, async () => {
  const result = await runCode(
    PYTHON,
    "import socket\ntry:\n    socket.create_connection(('1.1.1.1', 80), 2)\n    print('connected')\nexcept OSError:\n    print('blocked')"
  )
  assert.ok(typeof result === 'object')
  assert.equal(result.output, 'blocked')
})

test('a missing interpreter is reported, not thrown', async () => {
  assert.equal(await runCode('/nonexistent/python', 'print(1)'), 'no-python')
})

test(
  'on the Mac the script cannot read the private folders or start open',
  { skip: process.platform !== 'darwin' },
  async () => {
    const result = await runCode(
      PYTHON,
      [
        'import os, subprocess',
        "home = os.path.expanduser('~')",
        'try:',
        "    os.listdir(os.path.join(home, 'Library', 'Application Support'))",
        "    print('read')",
        'except OSError:',
        "    print('blocked')",
        'try:',
        "    subprocess.run(['/usr/bin/osascript', '-e', '1'], check=True, capture_output=True)",
        "    print('ran')",
        'except Exception:',
        "    print('blocked')"
      ].join('\n')
    )
    assert.ok(typeof result === 'object')
    assert.equal(result.output, 'blocked\nblocked')
  }
)

test('the interpreter never opens the home or a personal folder', () => {
  const home = '/Users/a'
  const yes = () => true
  for (const path of [home, '/Users', '/', `${home}/Documents`, `${home}/Library`])
    assert.equal(mayOpen(path, home, yes), false, path)
  assert.equal(
    mayOpen(`${home}/bin-folder`, home, () => false),
    false
  )
  assert.equal(mayOpen(`${home}/venv`, home, yes), true)
  assert.equal(
    mayOpen(`${home}/Documents/progetto/.venv`, home, () => false),
    true
  )
  assert.equal(
    mayOpen('/opt/homebrew', home, () => false),
    true
  )
})

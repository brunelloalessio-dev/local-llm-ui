// Checks the changes to files the model may propose: what it may ask, which files it may name, and writing and undoing.
import assert from 'node:assert/strict'
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { applyEdits, hashOf, planChange, restoreChanges, writeChanges } from '../src/main/fileChange'
import { forgetGrants, grantPath, resolveGranted } from '../src/main/fileGrants'
import { patchCounts, patchFromArgs, patchResultNote } from '../src/shared/patch'

test('the edits of one file are grouped, and each needs a text to find', () => {
  const parsed = patchFromArgs({
    modifiche: [
      { file: 'a.ts', trova: 'let x', sostituisci: 'const x' },
      { file: 'a.ts', trova: 'foo', sostituisci: '' },
      { file: 'b.ts', trova: 'bar', sostituisci: 'baz' }
    ]
  })
  assert.ok('requests' in parsed)
  assert.deepEqual(
    parsed.requests.map((request) => [request.file, request.edits.length]),
    [
      ['a.ts', 2],
      ['b.ts', 1]
    ]
  )
})

test('an empty, equal, too long or incomplete request is refused', () => {
  const bad = [
    {},
    { modifiche: [] },
    { modifiche: [{ file: 'a', trova: '', sostituisci: 'x' }] },
    { modifiche: [{ file: '', trova: 'a', sostituisci: 'x' }] },
    { modifiche: [{ file: 'a', trova: 'x', sostituisci: 'x' }] },
    { modifiche: [{ file: 'a', trova: 'x'.repeat(7000), sostituisci: 'y' }] },
    { modifiche: [null] }
  ]
  for (const args of bad) assert.ok('errore' in patchFromArgs(args), JSON.stringify(args).slice(0, 60))
  const many = Array.from({ length: 6 }, (_, index) => ({ file: `f${index}`, trova: 'a', sostituisci: 'b' }))
  assert.ok('errore' in patchFromArgs({ modifiche: many }))
})

test('lines added and removed are counted', () => {
  assert.deepEqual(patchCounts([{ find: 'a\nb', replace: 'c' }]), { added: 1, removed: 2 })
  assert.deepEqual(patchCounts([{ find: 'a', replace: '' }]), { added: 0, removed: 1 })
})

test('a text to find must occur exactly once', () => {
  assert.deepEqual(applyEdits('one two', [{ find: 'two', replace: '2' }]), { after: 'one 2' })
  assert.ok('errore' in applyEdits('one two two', [{ find: 'two', replace: '2' }]))
  assert.ok('errore' in applyEdits('one', [{ find: 'three', replace: '3' }]))
  // The second edit sees the result of the first.
  assert.deepEqual(
    applyEdits('a b', [
      { find: 'a', replace: 'x' },
      { find: 'x b', replace: 'y' }
    ]),
    { after: 'y' }
  )
})

test('a file with Windows line endings is matched and keeps them', () => {
  assert.deepEqual(applyEdits('a\r\nb\r\nc', [{ find: 'a\nb', replace: 'x\ny' }]), { after: 'x\r\ny\r\nc' })
})

test('only files the window allowed can be named', () => {
  forgetGrants()
  assert.ok('errore' in resolveGranted('c1', '/etc/hosts'))
  assert.ok('errore' in resolveGranted('c1', 'hosts'))
  grantPath('c1', '/etc/hosts', 'file')
  assert.deepEqual(resolveGranted('c1', 'hosts'), { path: '/etc/hosts' })
  assert.deepEqual(resolveGranted('c1', '/etc/hosts'), { path: '/etc/hosts' })
  // Another chat was not given this file.
  assert.ok('errore' in resolveGranted('c2', 'hosts'))
  // Another file in the same folder was not allowed.
  assert.ok('errore' in resolveGranted('c1', '/etc/passwd'))
  forgetGrants()
})

test('files directly inside an allowed folder can be named, deeper ones cannot', async () => {
  forgetGrants()
  const folder = await mkdtemp(join(tmpdir(), 'fioca-grant-'))
  try {
    await writeFile(join(folder, 'notes.txt'), 'x')
    grantPath('c1', folder, 'folder')
    assert.deepEqual(resolveGranted('c1', 'notes.txt'), { path: join(folder, 'notes.txt') })
    assert.ok('errore' in resolveGranted('c1', join(folder, 'sub', 'deep.txt')))
  } finally {
    forgetGrants()
    await rm(folder, { recursive: true, force: true })
  }
})

test('changes are written together, kept, and undone only if nobody touched the files', async () => {
  const folder = await mkdtemp(join(tmpdir(), 'fioca-patch-'))
  try {
    const a = join(folder, 'a.txt')
    const b = join(folder, 'b.txt')
    await writeFile(a, 'hello world\n')
    await writeFile(b, 'one\ntwo\n')
    const files = [
      { name: 'a.txt', path: a, edits: [{ find: 'world', replace: 'Fioca' }] },
      { name: 'b.txt', path: b, edits: [{ find: 'two', replace: '2' }] }
    ]
    const backup = join(folder, 'backup')
    const written = await writeChanges(files, backup)
    assert.ok('files' in written)
    assert.equal(await readFile(a, 'utf8'), 'hello Fioca\n')
    assert.equal(await readFile(b, 'utf8'), 'one\n2\n')
    assert.equal(written.files[0].appliedHash, hashOf('hello Fioca\n'))
    // Written once: the same edits no longer find their text.
    assert.ok('errore' in (await planChange(a, files[0].edits)))

    // Someone changes a file after: «Undo» refuses and writes nothing.
    await writeFile(b, 'one\n2\nthree\n')
    assert.ok((await restoreChanges(written.files, backup)).errore)
    assert.equal(await readFile(a, 'utf8'), 'hello Fioca\n')

    await writeFile(b, 'one\n2\n')
    assert.deepEqual(await restoreChanges(written.files, backup), {})
    assert.equal(await readFile(a, 'utf8'), 'hello world\n')
    assert.equal(await readFile(b, 'utf8'), 'one\ntwo\n')
  } finally {
    await rm(folder, { recursive: true, force: true })
  }
})

test('if one file cannot be changed, none is', async () => {
  const folder = await mkdtemp(join(tmpdir(), 'fioca-patch-'))
  try {
    const a = join(folder, 'a.txt')
    const b = join(folder, 'b.txt')
    await writeFile(a, 'alpha')
    await writeFile(b, 'beta')
    const result = await writeChanges(
      [
        { name: 'a.txt', path: a, edits: [{ find: 'alpha', replace: 'A' }] },
        { name: 'b.txt', path: b, edits: [{ find: 'missing', replace: 'B' }] }
      ],
      join(folder, 'backup')
    )
    assert.ok('errore' in result)
    assert.equal(await readFile(a, 'utf8'), 'alpha')
  } finally {
    await rm(folder, { recursive: true, force: true })
  }
})

test('a file that is not text is refused', async () => {
  const folder = await mkdtemp(join(tmpdir(), 'fioca-patch-'))
  try {
    const binary = join(folder, 'x.bin')
    await writeFile(binary, Buffer.from([1, 2, 0, 3]))
    assert.ok('errore' in (await planChange(binary, [{ find: 'a', replace: 'b' }])))
  } finally {
    await rm(folder, { recursive: true, force: true })
  }
})

test('the model is told once whether the changes were applied', () => {
  const card = { files: [{ name: 'a.ts', path: '/a.ts', edits: [] }], state: 'applied' as const }
  assert.match(patchResultNote(card), /a\.ts/)
  assert.equal(patchResultNote({ ...card, told: true }), '')
  assert.equal(patchResultNote({ ...card, state: 'proposed' }), '')
  assert.match(patchResultNote({ ...card, state: 'dropped' }), /non ha applicato/)
})

// «Save the work» on a real temporary repository: secrets stay out, only ticked files go in, never a push.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { changesIn, commitIn } from '../src/main/coding/saveWork'

/** Runs git in a folder and returns what it wrote. */
const git = (cwd: string, ...args: string[]) => execFileSync('git', args, { cwd, encoding: 'utf8' }).trim()

/** A repository with one commit and some changes, one of them a `.env`. */
function repo(): string {
  const path = mkdtempSync(join(tmpdir(), 'fioca-save-'))
  git(path, 'init', '-q')
  git(path, 'config', 'user.email', 'prova@example.com')
  git(path, 'config', 'user.name', 'Prova')
  writeFileSync(join(path, 'a.txt'), 'uno\n')
  git(path, 'add', '.')
  git(path, 'commit', '-q', '-m', 'start')
  writeFileSync(join(path, 'a.txt'), 'uno cambiato\n')
  writeFileSync(join(path, 'nuovo file.txt'), 'nuovo\n')
  writeFileSync(join(path, '.env'), 'KEY=segreta\n')
  return path
}

test('the changes are split into files to save and secrets kept out', async () => {
  const path = repo()
  assert.deepEqual(await changesIn(path), {
    ok: true,
    changed: ['a.txt', 'nuovo file.txt'],
    secrets: ['.env']
  })
})

test('only the ticked files go into the commit, with the message, and the secret stays out', async () => {
  const path = repo()
  const found = await changesIn(path)
  assert.ok(found.ok)
  if (!found.ok) return
  assert.deepEqual(await commitIn(path, found.changed, ['a.txt'], 'Changes a\n\nWhy it changes.'), { ok: true })
  assert.equal(git(path, 'log', '-1', '--format=%B'), 'Changes a\n\nWhy it changes.')
  assert.equal(git(path, 'show', '--name-only', '--format=', 'HEAD'), 'a.txt')
  assert.match(git(path, 'status', '--short'), /\?\? \.env/)
  assert.match(git(path, 'status', '--short'), /\?\? "nuovo file\.txt"/)
})

test('a file not among the changes, a secret or an empty message stops the commit', async () => {
  const path = repo()
  const found = await changesIn(path)
  if (!found.ok) return assert.fail('no changes')
  assert.equal((await commitIn(path, found.changed, ['.env'], 'Adds the key')).ok, false)
  assert.equal((await commitIn(path, found.changed, ['../fuori.txt'], 'Adds')).ok, false)
  assert.equal((await commitIn(path, found.changed, ['a.txt'], '   ')).ok, false)
  assert.equal(git(path, 'log', '--format=%s'), 'start')
})

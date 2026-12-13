// Checks the automatic commit of a Coding chat and the line that puts the model in Plan mode.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { commitChange } from '../src/main/coding/commit'
import { codingPrompt } from '../src/main/reply/codingTurn'

/** Runs git in a folder and returns what it wrote. */
const git = (cwd: string, ...args: string[]) => execFileSync('git', args, { cwd, encoding: 'utf8' }).trim()

test('an approved change goes into a commit of its own file, and nothing else is swept up', async () => {
  const repo = mkdtempSync(join(tmpdir(), 'fioca-commit-'))
  git(repo, 'init', '-q')
  git(repo, 'config', 'user.email', 'prova@example.com')
  git(repo, 'config', 'user.name', 'Prova')
  writeFileSync(join(repo, 'a.txt'), 'uno\n')
  writeFileSync(join(repo, 'b.txt'), 'due\n')
  git(repo, 'add', '.')
  git(repo, 'commit', '-q', '-m', 'start')
  writeFileSync(join(repo, 'a.txt'), 'uno cambiato\n')
  // Work the person had not saved: it must stay out of the commit.
  writeFileSync(join(repo, 'b.txt'), 'due, a metà\n')
  assert.equal(await commitChange(repo, 'a.txt', 'edit'), true)
  assert.equal(git(repo, 'log', '-1', '--format=%s'), 'Fioca: edits a.txt')
  assert.equal(git(repo, 'show', '--name-only', '--format=', 'HEAD'), 'a.txt')
  assert.match(git(repo, 'status', '--short'), /^M b\.txt$/m)
})

test('a commit that git refuses reports false instead of throwing', async () => {
  const repo = mkdtempSync(join(tmpdir(), 'fioca-commit-'))
  assert.equal(await commitChange(repo, 'missing.txt', 'write'), false)
})

test('Plan mode adds one fixed line to the prompt, and only then', () => {
  const normal = codingPrompt('app')
  const plan = codingPrompt('app', true)
  assert.ok(!normal.includes('MODALITÀ PIANO'))
  assert.ok(plan.startsWith(normal))
  assert.match(plan, /MODALITÀ PIANO/)
})

// * Windows does not allow «*» in a file name, so there the case cannot happen.
test(
  'a file named like a pathspec is committed by its own name only',
  { skip: process.platform === 'win32' },
  async () => {
    const repo = mkdtempSync(join(tmpdir(), 'fioca-commit-'))
    git(repo, 'init', '-q')
    git(repo, 'config', 'user.email', 'prova@example.com')
    git(repo, 'config', 'user.name', 'Prova')
    writeFileSync(join(repo, 'other.txt'), 'x\n')
    git(repo, 'add', '.')
    git(repo, 'commit', '-q', '-m', 'start')
    writeFileSync(join(repo, 'other.txt'), 'changed, not saved by the person\n')
    writeFileSync(join(repo, '*'), 'star\n')
    assert.equal(await commitChange(repo, '*', 'write'), true)
    assert.equal(git(repo, 'show', '--name-only', '--format=', 'HEAD'), '*')
    assert.match(git(repo, 'status', '--short'), /^M other\.txt$/m)
  }
)

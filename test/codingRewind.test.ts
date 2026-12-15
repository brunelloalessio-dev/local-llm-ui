// Checks «Back to here» in a coding chat: the plan the confirmation shows, and going back on a fake
// repository in a temporary folder, stopping at a file someone else changed. Never a real repository.
import assert from 'node:assert/strict'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { after, test } from 'node:test'
import { app } from 'electron'
import type { CodingAction } from '../src/shared/coding'
import { rewindPlan } from '../src/shared/codingRewind'
import { changeFile } from '../src/main/coding/files'
import { rewindTo } from '../src/main/coding/rewind'
import { codingChanges, undoFile } from '../src/main/coding/changes'

const root = realpathSync(mkdtempSync(join(tmpdir(), 'lume-rewind-')))
after(() => rmSync(root, { recursive: true, force: true }))

/**
 * A fake repository with three files.
 *
 * @param name - its folder name
 * @returns its path
 */
function makeRepo(name: string): string {
  const repo = join(root, name)
  mkdirSync(join(repo, 'src'), { recursive: true })
  writeFileSync(join(repo, 'src', 'a.ts'), 'a0\n')
  writeFileSync(join(repo, 'src', 'b.ts'), 'b0\n')
  writeFileSync(join(repo, 'c.md'), 'c0\n')
  return repo
}

/**
 * Changes a file as an approved step does, and gives back its line in the record.
 *
 * @param chat - the chat id
 * @param repo - the repository
 * @param target - the file, as the record names it
 * @param text - the new content, or null to delete
 * @returns the step
 */
function step(chat: string, repo: string, target: string, text: string | null): CodingAction {
  const { backup, after: hash } = changeFile(chat, join(repo, target), text)
  const kind = text === null ? 'delete' : 'edit'
  return {
    id: `${target}-${Math.random()}`,
    at: Date.now(),
    kind,
    target,
    by: 'computer',
    ok: true,
    backup,
    after: hash
  }
}

/** A command step: it cannot be undone. */
const command = (target: string): CodingAction => ({
  id: `cmd-${Math.random()}`,
  at: Date.now(),
  kind: 'command',
  target,
  by: 'computer',
  ok: true
})

/** The text of a file of the repository, or null if it is gone. */
const text = (repo: string, file: string) =>
  existsSync(join(repo, file)) ? readFileSync(join(repo, file), 'utf8') : null

test('the plan lists later files most recent first, once each, and the commands that stay', () => {
  const repo = makeRepo('plan')
  const first = step('plan', repo, 'src/a.ts', 'a1\n')
  const log = [
    first,
    step('plan', repo, 'src/b.ts', 'b1\n'),
    command('npm install'),
    step('plan', repo, 'src/a.ts', 'a2\n'),
    { ...command('npm test'), ok: false }
  ]
  const plan = rewindPlan(log, first.id)
  assert.deepEqual(plan?.files, ['src/a.ts', 'src/b.ts'])
  assert.deepEqual(plan?.commands, ['npm install'])
  assert.equal(plan?.steps.length, 2)
  assert.equal(rewindPlan(log, 'nope'), null)
  assert.equal(rewindPlan(log, log[4].id)?.steps.length, 0)
})

test('going back undoes every later file step, from the most recent, and leaves the chosen one', () => {
  const repo = makeRepo('back')
  const first = step('back', repo, 'src/a.ts', 'a1\n')
  const log = [
    first,
    step('back', repo, 'src/b.ts', 'b1\n'),
    command('npm install'),
    step('back', repo, 'src/a.ts', 'a2\n'),
    step('back', repo, 'c.md', null),
    step('back', repo, 'src/new.ts', 'n\n')
  ]
  const result = rewindTo('back', repo, log, first.id)
  assert.deepEqual(result, { ok: true, undone: 4 })
  assert.equal(text(repo, 'src/a.ts'), 'a1\n')
  assert.equal(text(repo, 'src/b.ts'), 'b0\n')
  assert.equal(text(repo, 'c.md'), 'c0\n')
  assert.equal(text(repo, 'src/new.ts'), null)
  assert.equal(first.undone, undefined)
  assert.deepEqual(
    log.map((action) => Boolean(action.undone)),
    [false, true, false, true, true, true]
  )
  // Nothing left after it: a second time does nothing.
  assert.equal(rewindTo('back', repo, log, first.id).ok, false)
})

test('it stops at the first file changed by someone else and says what is left', () => {
  const repo = makeRepo('stop')
  const first = step('stop', repo, 'c.md', 'c1\n')
  const log = [
    first,
    step('stop', repo, 'src/a.ts', 'a1\n'),
    step('stop', repo, 'src/b.ts', 'b1\n'),
    step('stop', repo, 'src/new.ts', 'n\n')
  ]
  writeFileSync(join(repo, 'src', 'b.ts'), 'changed by hand\n')
  const result = rewindTo('stop', repo, log, first.id)
  assert.deepEqual(result, { ok: false, why: 'changed', at: 'src/b.ts', left: ['src/b.ts', 'src/a.ts'] })
  // The most recent step was put back; the older ones are untouched.
  assert.equal(text(repo, 'src/new.ts'), null)
  assert.equal(text(repo, 'src/b.ts'), 'changed by hand\n')
  assert.equal(text(repo, 'src/a.ts'), 'a1\n')
  assert.deepEqual(
    log.map((action) => Boolean(action.undone)),
    [false, false, false, true]
  )
})

test('a record that points outside the repository is not followed', () => {
  const repo = makeRepo('outside')
  const first = step('outside', repo, 'c.md', 'c1\n')
  const later = { ...step('outside', repo, 'src/a.ts', 'a1\n'), target: '../elsewhere.txt' }
  const result = rewindTo('outside', repo, [first, later], first.id)
  assert.deepEqual(result, { ok: false, why: 'path', at: '../elsewhere.txt', left: ['../elsewhere.txt'] })
  assert.equal(rewindTo('outside', join(root, 'gone'), [first, later], first.id).ok, false)
})

test('a copy that cannot be read stops the rewind, and what was put back stays marked', () => {
  const repo = makeRepo('broken')
  const first = step('broken', repo, 'c.md', 'c1\n')
  const log = [first, step('broken', repo, 'src/a.ts', 'a1\n'), step('broken', repo, 'src/b.ts', 'b1\n')]
  writeFileSync(join(app.getPath('userData'), 'coding-backups', 'broken', log[1].backup ?? ''), '{not json')
  const result = rewindTo('broken', repo, log, first.id)
  assert.deepEqual(result, { ok: false, why: 'gone', at: 'src/a.ts', left: ['src/a.ts'] })
  assert.equal(text(repo, 'src/b.ts'), 'b0\n')
  assert.deepEqual(
    log.map((action) => Boolean(action.undone)),
    [false, false, true]
  )
})

test('the review shows each file once against how it was before the chat, and undoes it alone', () => {
  const repo = makeRepo('review')
  const log = [
    step('review', repo, 'src/a.ts', 'a1\n'),
    step('review', repo, 'c.md', 'c1\n'),
    step('review', repo, 'src/a.ts', 'a2\n'),
    step('review', repo, 'new.txt', 'n\n')
  ]
  const changes = codingChanges('review', repo, log)
  assert.deepEqual(
    changes.map((change) => [change.path, change.added, change.removed, change.problem]),
    [
      ['c.md', 1, 1, undefined],
      ['src/a.ts', 1, 1, undefined],
      ['new.txt', 1, 0, undefined]
    ]
  )
  assert.match(changes[1].diff, /-1\ta0\n\+1\ta2/)
  assert.equal(undoFile('review', repo, log, 'src/a.ts'), 'ok')
  assert.deepEqual([text(repo, 'src/a.ts'), text(repo, 'c.md')], ['a0\n', 'c1\n'])
  assert.deepEqual(
    codingChanges('review', repo, log).map((change) => change.path),
    ['c.md', 'new.txt']
  )
})

test('a file changed by someone else is marked and not touched, and only recorded files are undone', () => {
  const repo = makeRepo('foreign')
  const log = [step('foreign', repo, 'c.md', 'c1\n')]
  writeFileSync(join(repo, 'c.md'), 'mine\n')
  assert.equal(codingChanges('foreign', repo, log)[0].problem, 'changed')
  assert.equal(undoFile('foreign', repo, log, 'c.md'), 'changed')
  assert.equal(undoFile('foreign', repo, log, 'src/a.ts'), 'path')
  assert.equal(text(repo, 'c.md'), 'mine\n')
})

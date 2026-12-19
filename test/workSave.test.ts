import assert from 'node:assert/strict'
import { test } from 'node:test'
import { changedFiles, cleanCommitMessage, commitCommands, looksSecret } from '../src/shared/workSave'

test('files that hold keys or passwords look secret, templates do not', () => {
  for (const path of [
    '.env',
    'app/.env.local',
    'id_rsa',
    'certs/server.pem',
    'config/credentials.json',
    'secrets.yaml',
    '.npmrc'
  ])
    assert.equal(looksSecret(path), true, path)
  for (const path of ['.env.example', 'src/env.ts', 'keyboard.ts', 'docs/secret-sauce.md', 'README.md'])
    assert.equal(looksSecret(path), false, path)
})

test('the changed files are read from git status, renames with their new path', () => {
  assert.deepEqual(changedFiles(' M src/a.ts\0?? nuovo file.txt\0R  new.ts\0old.ts\0D  gone.md\0'), [
    { path: 'src/a.ts', status: 'M' },
    { path: 'nuovo file.txt', status: '??' },
    { path: 'new.ts', status: 'R' },
    { path: 'gone.md', status: 'D' }
  ])
  assert.deepEqual(changedFiles(''), [])
})

test('the message of the model becomes a clean subject and a short body', () => {
  assert.equal(
    cleanCommitMessage('```\nCommit: "Adds the login page"\n\nThe form checks the email.\n```'),
    'Adds the login page\n\nThe form checks the email.'
  )
  assert.equal(cleanCommitMessage('   '), '')
  assert.equal(cleanCommitMessage(42), '')
  assert.equal(cleanCommitMessage('{}'), '')
  assert.ok(cleanCommitMessage('x'.repeat(300)).length <= 100)
})

test('the command on the card is the one that runs, quoted where needed, and never pushes', () => {
  const lines = commitCommands({ files: ['src/a.ts', 'nuovo file.txt'], message: "Fixes Anna's bug" })
  assert.deepEqual(lines, [
    "git --literal-pathspecs add -A -- src/a.ts 'nuovo file.txt'",
    "git --literal-pathspecs commit -m 'Fixes Anna'\\''s bug' -- src/a.ts 'nuovo file.txt'"
  ])
  assert.ok(lines.every((line) => !/push|--force|reset|rebase/.test(line)))
})

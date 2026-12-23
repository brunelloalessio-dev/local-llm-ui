// The tests make their own git repositories: started by a hook, they must not work on the repository of the hook.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'

test('what git tells a hook does not reach the tests', () => {
  const resolve = new URL('./resolve.mjs', import.meta.url).href
  const seen = execFileSync(
    process.execPath,
    ['--import', resolve, '-e', 'console.log(Object.keys(process.env).filter((name) => /^GIT_/.test(name)).join())'],
    {
      cwd: fileURLToPath(new URL('..', import.meta.url)),
      env: { ...process.env, GIT_DIR: '/nowhere/.git', GIT_INDEX_FILE: '/nowhere/index', GIT_WORK_TREE: '/nowhere' },
      encoding: 'utf8'
    }
  )
  assert.equal(seen.trim(), '')
})

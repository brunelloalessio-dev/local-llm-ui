// The key of this computer in the Keychain: made only when there is none, never over a refusal.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { machineKey, openSecret, sealSecret, type SecurityTool } from '../src/main/storage/keychain'

/** A Keychain made of one string; `refuse` makes it answer as when the person says no. */
function fake(refuse = 0) {
  let stored = ''
  const calls: string[][] = []
  const run: SecurityTool = (args, input = '') => {
    calls.push(args)
    if (args[0] === '-i') {
      stored = /-w "([0-9a-f]+)"/.exec(input)?.[1] ?? ''
      return ''
    }
    if (refuse) throw Object.assign(new Error('no'), { status: refuse })
    if (!stored) throw Object.assign(new Error('not found'), { status: 44 })
    return `${stored}\n`
  }
  return { run, calls }
}

test('the key is made once, and never put among the arguments', () => {
  const keychain = fake()
  const first = machineKey(keychain.run, 'test')
  assert.equal(first.length, 32)
  assert.deepEqual(machineKey(keychain.run, 'test'), first)
  const added = keychain.calls.filter((args) => args[0] === '-i')
  assert.equal(added.length, 1)
  assert.ok(!keychain.calls.flat().includes(first.toString('hex')))
})

test('a refused or locked Keychain makes no new key', () => {
  const keychain = fake(128)
  assert.throws(() => machineKey(keychain.run, 'test'))
  assert.ok(keychain.calls.every((args) => args[0] !== '-i'))
})

test('a test copy locks secrets as before, without the Keychain', () => {
  assert.equal(openSecret(sealSecret('segreto')), 'segreto')
  assert.ok(sealSecret('segreto').toString().startsWith('cifrato:'))
})

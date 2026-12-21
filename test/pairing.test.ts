// Pairing another computer (`main/pairing.ts`): six figures, two minutes, one use, and no room to guess.
import assert from 'node:assert/strict'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { app } from 'electron'
import { listDevices, verifyDeviceKey } from '../src/main/deviceKeys'
import { pairingOpen, redeemPairing, startPairing, stopPairing } from '../src/main/pairing'
import { PAIRING_MS, PAIRING_TRIES } from '../src/shared/limits'

app.setPath('userData', mkdtempSync(join(tmpdir(), 'lume-pairing-')))
const now = 1_000_000
/** Another code than the right one. */
const wrong = (code: string) => (code === '000000' ? '000001' : '000000')

test('the right code gives a key once', () => {
  const { code, expires } = startPairing(now)
  assert.match(code, /^\d{6}$/)
  assert.equal(expires, now + PAIRING_MS)
  const paired = redeemPairing(code, '  Mac di   Anna ', now + 1000)
  assert.ok(paired && verifyDeviceKey(paired.id, paired.key))
  assert.equal(listDevices().at(-1)?.name, 'Mac di Anna')
  assert.equal(redeemPairing(code, 'Altro', now + 2000), null)
  assert.equal(pairingOpen(now + 2000), false)
})

test('a late code, no code and a stopped one give nothing', () => {
  const late = startPairing(now)
  assert.equal(redeemPairing(late.code, 'x', now + PAIRING_MS + 1), null)
  assert.equal(redeemPairing('123456', 'x', now), null)
  const stopped = startPairing(now)
  stopPairing()
  assert.equal(redeemPairing(stopped.code, 'x', now), null)
})

test('after a few wrong codes the right one is dead too', () => {
  const { code } = startPairing(now)
  for (let tries = 0; tries < PAIRING_TRIES; tries += 1) assert.equal(redeemPairing(wrong(code), 'x', now), null)
  assert.equal(redeemPairing(code, 'x', now), null)
  assert.equal(pairingOpen(now), false)
})

test('a new code takes the place of the old one, and what is not a code counts as wrong', () => {
  const old = startPairing(now)
  let next = startPairing(now)
  while (next.code === old.code) next = startPairing(now)
  assert.equal(redeemPairing(old.code, 'x', now), null)
  for (const bad of [null, 123456, {}, '12345', '1234567']) assert.equal(redeemPairing(bad, 'x', now), null)
  assert.equal(pairingOpen(now), false)
})

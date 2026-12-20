// Checks the keys of the paired computers (`main/deviceKeys.ts`): one key per computer, kept only as a
// hash, revocable one by one. Every file is in a temporary folder: never the real data.
import assert from 'node:assert/strict'
import { mkdirSync, mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { after, test } from 'node:test'
import { app } from 'electron'
import { addDevice, deviceKeysFile, listDevices, revokeDevice, verifyDeviceKey } from '../src/main/deviceKeys'

const root = mkdtempSync(join(tmpdir(), 'lume-chiavi-'))
mkdirSync(join(root, 'data'))
app.setPath('userData', join(root, 'data'))
after(() => rmSync(root, { recursive: true, force: true }))

test('a new key is shown once and verifies', () => {
  const device = addDevice('Mac di Anna')
  assert.ok(device.key.length >= 32)
  assert.equal(verifyDeviceKey(device.id, device.key), true)
  assert.equal(verifyDeviceKey(device.id, device.key + 'x'), false)
  assert.equal(verifyDeviceKey('unknown', device.key), false)
})

test('the file never holds the key in clear', () => {
  const device = addDevice('Mac mini')
  assert.equal(readFileSync(deviceKeysFile(), 'utf8').includes(device.key), false)
})

test('the list shows name, creation and last use, never the key', () => {
  const device = addDevice('Portatile')
  assert.equal(verifyDeviceKey(device.id, device.key), true)
  const listed = listDevices().find((item) => item.id === device.id)
  assert.equal(listed?.name, 'Portatile')
  assert.ok(typeof listed?.lastUsed === 'number')
  assert.equal(JSON.stringify(listed).includes(device.key), false)
})

test('a revoked key stops working, the others keep working', () => {
  const first = addDevice('Uno')
  const second = addDevice('Due')
  assert.equal(revokeDevice(first.id), true)
  assert.equal(verifyDeviceKey(first.id, first.key), false)
  assert.equal(verifyDeviceKey(second.id, second.key), true)
  assert.equal(revokeDevice(first.id), false)
})

test('a name that is empty or too long is cleaned', () => {
  const empty = addDevice('   ')
  const long = addDevice('a'.repeat(500))
  const devices = listDevices()
  assert.equal(devices.find((item) => item.id === empty.id)?.name, 'Computer')
  assert.ok((devices.find((item) => item.id === long.id)?.name.length ?? 999) <= 60)
})

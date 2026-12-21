// The server for the paired computers (`main/tlsServer.ts`): shut without a key, the same answer to every mistake,
// and what a paired computer may see and change.
import assert from 'node:assert/strict'
import { request } from 'node:https'
import { connect } from 'node:net'
import { after, before, test } from 'node:test'
import { safeStorage } from 'electron'
import { addDevice, listDevices, revokeDevice } from '../src/main/deviceKeys'
import { startPairing, stopPairing } from '../src/main/pairing'
import { applyNetwork, startRemote, stopRemote } from '../src/main/remote'
import { getSettings, loadStore, updateSettings } from '../src/main/store'
import { fingerprintOf, serverIdentity } from '../src/main/tlsCertificate'
import { tlsListening } from '../src/main/tlsServer'
import { DEVICE_CONNECTIONS_EACH, PAIRING_TRIES } from '../src/shared/limits'
import { OPERATION_NAMES } from '../src/shared/operations'

const PORT = 21000 + (process.pid % 2000)
process.env.LUME_PORTA = String(PORT)

type Options = { method?: string; key?: string; body?: unknown; headers?: Record<string, string> }
/** A request to the second server, whatever its certificate. */
function ask(path: string, { method = 'GET', key, body, headers }: Options = {}) {
  return new Promise<{ status: number; text: string; seen: string }>((resolve, reject) => {
    const req = request(
      {
        host: '127.0.0.1',
        port: PORT + 1,
        path,
        method,
        agent: false,
        rejectUnauthorized: false,
        headers: { ...(key && { authorization: `Bearer ${key}` }), ...headers }
      },
      (res) => {
        const seen = fingerprintOf((res.socket as import('node:tls').TLSSocket).getPeerCertificate().raw)
        let text = ''
        res.on('data', (chunk) => (text += chunk))
        res.on('end', () => resolve({ status: res.statusCode ?? 0, text, seen }))
      }
    )
    req.on('error', reject)
    req.end(body === undefined ? undefined : JSON.stringify(body))
  })
}
const settle = () => new Promise((resolve) => setTimeout(resolve, 80))
/** Pairs a computer and gives what it puts in its requests. */
async function paired(name = 'Portatile'): Promise<{ id: string; key: string }> {
  const { id, key } = addDevice(name)
  applyNetwork()
  await settle()
  return { id, key: `${id}.${key}` }
}

before(async () => {
  loadStore()
  updateSettings({ soloMac: false })
  startRemote()
  await settle()
})
after(() => stopRemote())

test('nobody is listening without a key or a code, nor with «Only this computer»', async () => {
  assert.equal(tlsListening(), false)
  await assert.rejects(ask('/api/health'))
  startPairing()
  applyNetwork()
  await settle()
  assert.equal(tlsListening(), true)
  updateSettings({ soloMac: true })
  applyNetwork()
  await settle()
  assert.equal(tlsListening(), false)
  updateSettings({ soloMac: false })
  stopPairing()
  applyNetwork()
  await settle()
  assert.equal(tlsListening(), false)
})

test('the code pairs once, and every mistake has the same answer', async () => {
  const { code } = startPairing()
  applyNetwork()
  await settle()
  const wrong = await ask('/api/pair', {
    method: 'POST',
    body: { code: code === '111111' ? '222222' : '111111', name: 'x' }
  })
  assert.equal(wrong.status, 401)
  const good = await ask('/api/pair', { method: 'POST', body: { code, name: 'Mac di Anna' } })
  assert.equal(good.status, 200)
  assert.equal(good.seen, fingerprintOf(serverIdentity()!.cert))
  const { id, key } = JSON.parse(good.text) as { id: string; key: string }
  const key_ = `${id}.${key}`
  assert.equal((await ask('/api/state', { key: key_ })).status, 200)
  const answers = await Promise.all([
    ask('/api/pair', { method: 'POST', body: { code, name: 'x' } }),
    ask('/api/pair'),
    ask('/api/state'),
    ask('/api/health'),
    ask('/'),
    ask('/api/state', { key: `${id}.${'A'.repeat(43)}` }),
    ask('/api/state', { key: `${'0'.repeat(16)}.${key}` }),
    ask('/api/state', { key }),
    ask('/api/state', { key: key_, headers: { host: 'sito.example' } }),
    ask('/api/state', { key: key_, headers: { origin: 'https://lume-lemon-eight.vercel.app' } }),
    ask('/api/state', { key: key_, headers: { origin: 'null' } })
  ])
  for (const { status, text } of answers) assert.deepEqual([status, text], [wrong.status, wrong.text])
  revokeDevice(id)
  assert.equal((await ask('/api/state', { key: key_ })).status, 401)
})

test('too many wrong codes shut the door again, and one address cannot take every place', async () => {
  const { code } = startPairing()
  applyNetwork()
  await settle()
  const sockets = Array.from({ length: DEVICE_CONNECTIONS_EACH + 4 }, () => connect(PORT + 1, '127.0.0.1'))
  for (const socket of sockets) socket.on('error', () => undefined)
  await settle()
  assert.equal(sockets.filter((socket) => socket.closed).length, 4)
  for (const socket of sockets) socket.destroy()
  await settle()
  const wrong = code === '111111' ? '222222' : '111111'
  for (let tries = 0; tries < PAIRING_TRIES; tries += 1)
    assert.equal((await ask('/api/pair', { method: 'POST', body: { code: wrong, name: 'x' } })).status, 401)
  await new Promise((resolve) => setTimeout(resolve, 700))
  assert.equal(tlsListening(), false)
})

test('a revoked computer is out at the next request, and the last one shuts the door', async () => {
  const first = await paired('Uno')
  const second = await paired('Due')
  revokeDevice(first.id)
  applyNetwork()
  assert.equal((await ask('/api/state', { key: first.key })).status, 401)
  assert.equal((await ask('/api/state', { key: second.key })).status, 200)
  revokeDevice(second.id)
  applyNetwork()
  await settle()
  assert.deepEqual(listDevices(), [])
  assert.equal(tlsListening(), false)
})

test('with every permission off a paired computer changes and sees what a phone does', async () => {
  const { id, key } = await paired()
  updateSettings({
    ollamaUrl: 'http://127.0.0.1:11434',
    apiKey: 'segreta',
    telegramToken: '12:abc',
    pythonPath: '/usr/bin/python3'
  })
  const save = (settings: Record<string, unknown>) => ask('/api/settings', { method: 'POST', key, body: settings })
  const { text } = await save({
    ollamaUrl: 'http://altrove:1',
    telegramOn: true,
    devicePermissions: { connections: true, services: true }
  })
  assert.equal(getSettings().ollamaUrl, 'http://127.0.0.1:11434')
  assert.equal(getSettings().telegramOn, false)
  assert.deepEqual(getSettings().devicePermissions, { connections: false, services: false })
  assert.doesNotMatch(text, /segreta|12:abc|11434|python3/)

  // Switched on at the server: those settings only, and the secrets are written and never read.
  updateSettings({ devicePermissions: { connections: true, services: true } })
  const opened = await save({
    ollamaUrl: 'http://192.168.1.9:11434',
    apiKey: 'nuova-chiave',
    pythonPath: '/tmp/cattivo',
    codeRunOn: true,
    filesWriteOn: true,
    retentionDays: 1,
    autoCopyFolder: '/tmp',
    devicePermissions: { connections: false, services: false }
  })
  const now = getSettings()
  assert.equal(now.ollamaUrl, 'http://192.168.1.9:11434')
  assert.equal(now.apiKey, 'nuova-chiave')
  assert.equal(now.pythonPath, '/usr/bin/python3')
  assert.deepEqual([now.codeRunOn, now.filesWriteOn, now.autoCopyFolder], [false, false, ''])
  assert.notEqual(now.retentionDays, 1)
  assert.deepEqual(now.devicePermissions, { connections: true, services: true })
  assert.match(opened.text, /192\.168\.1\.9:11434/)
  assert.doesNotMatch(opened.text, /nuova-chiave|12:abc|python3/)
  // Its form does not know the secrets and sends them empty: they stay.
  await save({ apiKey: '', telegramToken: '', calendarUrl: '', temperature: 0.4 })
  assert.deepEqual(
    [getSettings().apiKey, getSettings().telegramToken, getSettings().temperature],
    ['nuova-chiave', '12:abc', 0.4]
  )
  // ! A key is not sent on to an address chosen from there: that would be a way to read it.
  updateSettings({ openaiBaseUrl: 'https://modelli.example/v1', extraHeaders: 'X-Chiave: 1' })
  await save({ openaiBaseUrl: 'https://modelli.example/v1', apiKey: '' })
  assert.deepEqual([getSettings().apiKey, getSettings().extraHeaders], ['nuova-chiave', 'X-Chiave: 1'])
  await save({ provider: 'openai', openaiBaseUrl: 'http://192.168.1.66/v1' })
  assert.deepEqual([getSettings().apiKey, getSettings().extraHeaders], ['', ''])
  await save({ openaiBaseUrl: 'http://192.168.1.67/v1', apiKey: 'per-lui' })
  assert.deepEqual([getSettings().apiKey, getSettings().extraHeaders], ['per-lui', ''])
  // ! Nor later: a key the keychain did not open at this start must not come back next to the new address.
  updateSettings({ openaiBaseUrl: 'https://modelli.example/v1', apiKey: 'chiave-di-casa', extraHeaders: 'X-Chiave: 2' })
  const open = safeStorage.decryptString
  safeStorage.decryptString = () => {
    throw new Error('refused')
  }
  loadStore()
  safeStorage.decryptString = open
  assert.equal(getSettings().apiKey, '')
  await save({ openaiBaseUrl: 'http://192.168.1.68/v1' })
  loadStore()
  assert.deepEqual([getSettings().apiKey, getSettings().extraHeaders], ['', ''])
  assert.equal(getSettings().openaiBaseUrl, 'http://192.168.1.68/v1')
  updateSettings({
    devicePermissions: { connections: false, services: false },
    provider: 'ollama',
    openaiBaseUrl: '',
    ollamaUrl: 'http://127.0.0.1:11434',
    apiKey: ''
  })
  revokeDevice(id)
  applyNetwork()
})

test('no operation of the network pairs a computer or lists them', () => {
  assert.deepEqual(
    OPERATION_NAMES.filter((name) => /pair|device|dispositiv|associ/i.test(name)),
    []
  )
})

// Checks what differs between Windows and Mac, and the answers for lume.local (`shared/mdns.ts`).
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { isRightAsset } from '../src/main/updater'
import { homeAddress } from '../src/main/mdnsAnnouncer'
import { defaultPython } from '../src/main/paths'
import { asksForAddress, addressReply } from '../src/shared/mdns'
import { isPythonName } from '../src/shared/python'

/** A fake network card with one IPv4 address. */
const card = (address: string, mac = 'aa:bb:cc:dd:ee:ff') => [
  { address, mac, family: 'IPv4' as const, internal: false, netmask: '', cidr: null }
]

test('on Windows Wi-Fi is preferred to virtual cards', () => {
  const cards = {
    'vEthernet (WSL)': card('172.20.0.1'),
    'Ethernet 2': card('192.168.56.1', '0a:00:27:00:00:0c'),
    'Wi-Fi': card('192.168.1.40')
  }
  assert.equal(homeAddress(cards), '192.168.1.40')
})

test('python is recognised with .exe too, and nothing else passes', () => {
  assert.ok(isPythonName('C:\\Users\\a\\AppData\\Local\\Lume\\python\\Scripts\\python.exe'))
  assert.ok(isPythonName('/Users/a/Documents/llm-locale/.venv/bin/python3.12'))
  assert.ok(!isPythonName('C:\\Windows\\System32\\cmd.exe'))
  assert.ok(!isPythonName('/bin/sh'))
  assert.match(defaultPython('win32'), /Scripts.python\.exe$/)
  assert.match(defaultPython('darwin'), /\.venv.bin.python$/)
})

test('each computer downloads its own file from the release', () => {
  const assets = ['Lume-2.0.0-arm64.dmg', 'Lume-2.0.0-setup.exe', 'Lume-2.0.0-setup.exe.blockmap', 'latest.yml']
  assert.deepEqual(
    assets.filter((name) => isRightAsset(name, 'darwin', 'arm64')),
    ['Lume-2.0.0-arm64.dmg']
  )
  assert.deepEqual(
    assets.filter((name) => isRightAsset(name, 'win32', 'x64')),
    ['Lume-2.0.0-setup.exe']
  )
  assert.deepEqual(
    assets.filter((name) => isRightAsset(name, 'darwin', 'x64')),
    []
  )
})

/**
 * A minimal mDNS packet with one question.
 *
 * @param name Name asked for, such as `lume.local`.
 * @param type Record type: 1 is an IPv4 address, 28 an IPv6 one.
 * @param isAnswer True to mark the packet as an answer.
 */
function question(name: string, type = 1, isAnswer = false): Uint8Array {
  const labels = name.split('.').flatMap((part) => [part.length, ...Buffer.from(part)])
  return new Uint8Array([0, 0, isAnswer ? 0x84 : 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, ...labels, 0, 0, type, 0, 1])
}

test('lume.local answers only who asks for its address', () => {
  assert.ok(asksForAddress(question('Lume.local'), 'lume.local'))
  assert.ok(!asksForAddress(question('altro.local'), 'lume.local'))
  assert.ok(!asksForAddress(question('lume.local', 28), 'lume.local'))
  assert.ok(!asksForAddress(question('lume.local', 1, true), 'lume.local'))
  // Two questions, the second pointing back to the «local» of the first, as phones do.
  const first = question('altro.local')
  const twoQuestions = new Uint8Array([...first, 4, ...Buffer.from('lume'), 0xc0, 12 + 6, 0, 1, 0, 1])
  twoQuestions[5] = 2
  assert.ok(asksForAddress(twoQuestions, 'lume.local'))
  // A broken packet crashes nothing, not even a pointer to itself.
  assert.ok(!asksForAddress(new Uint8Array([0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0xc0, 12]), 'lume.local'))
  assert.ok(!asksForAddress(new Uint8Array([1, 2, 3]), 'lume.local'))
})

test('the answer carries the name and the address', () => {
  const reply = addressReply('lume.local', '192.168.1.40')
  assert.equal(reply[2], 0x84)
  assert.equal(reply[7], 1)
  assert.ok(Buffer.from(reply).includes(Buffer.from('\x04lume\x05local\x00', 'latin1')))
  // oxlint-disable-next-line unicorn/no-useless-spread -- turns bytes into a plain array
  assert.deepEqual([...reply.slice(-6)], [0, 4, 192, 168, 1, 40])
})

test('addressInAnswer reads the address another computer gives for the name', async () => {
  const { addressInAnswer, addressQuestion, addressReply } = await import('../src/shared/mdns')
  assert.equal(addressInAnswer(addressReply('lume.local', '192.168.1.20'), 'lume.local'), '192.168.1.20')
  assert.equal(addressInAnswer(addressReply('other.local', '192.168.1.21'), 'lume.local'), null)
  // A question is not an answer, and a cut packet does not crash.
  assert.equal(addressInAnswer(addressQuestion('lume.local'), 'lume.local'), null)
  assert.equal(addressInAnswer(addressReply('lume.local', '192.168.1.20').slice(0, 25), 'lume.local'), null)
})

test('addressQuestion is understood by asksForAddress', async () => {
  const { addressQuestion, asksForAddress } = await import('../src/shared/mdns')
  assert.equal(asksForAddress(addressQuestion('lume.local'), 'lume.local'), true)
})

test('a goodbye (no time left) is not an answer that holds the name', async () => {
  const { addressInAnswer, addressReply } = await import('../src/shared/mdns')
  assert.equal(addressInAnswer(addressReply('lume.local', '192.168.1.20', 0), 'lume.local'), null)
})

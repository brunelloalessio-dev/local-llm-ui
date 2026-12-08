// Checks what differs between Windows and Mac, and the answers for lume.local (`shared/mdns.ts`).
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { fileAdatto } from '../src/main/aggiorna'
import { indirizzoDiCasa } from '../src/main/annuncio'
import { pythonDiPartenza } from '../src/main/percorsi'
import { chiedeIndirizzo, rispostaIndirizzo } from '../src/shared/mdns'
import { isPythonName } from '../src/shared/python'

/** A fake network card with one IPv4 address. */
const rete = (address: string, mac = 'aa:bb:cc:dd:ee:ff') => [
  { address, mac, family: 'IPv4' as const, internal: false, netmask: '', cidr: null }
]

test('su Windows si preferisce la Wi-Fi alle schede virtuali', () => {
  const reti = {
    'vEthernet (WSL)': rete('172.20.0.1'),
    'Ethernet 2': rete('192.168.56.1', '0a:00:27:00:00:0c'),
    'Wi-Fi': rete('192.168.1.40')
  }
  assert.equal(indirizzoDiCasa(reti), '192.168.1.40')
})

test('python si riconosce anche con .exe, e nient’altro passa', () => {
  assert.ok(isPythonName('C:\\Users\\a\\AppData\\Local\\Lume\\python\\Scripts\\python.exe'))
  assert.ok(isPythonName('/Users/a/Documents/llm-locale/.venv/bin/python3.12'))
  assert.ok(!isPythonName('C:\\Windows\\System32\\cmd.exe'))
  assert.ok(!isPythonName('/bin/sh'))
  assert.match(pythonDiPartenza('win32'), /Scripts.python\.exe$/)
  assert.match(pythonDiPartenza('darwin'), /\.venv.bin.python$/)
})

test('ogni computer scarica il suo file dalla release', () => {
  const file = ['Lume-2.0.0-arm64.dmg', 'Lume-2.0.0-setup.exe', 'Lume-2.0.0-setup.exe.blockmap', 'latest.yml']
  assert.deepEqual(file.filter((nome) => fileAdatto(nome, 'darwin', 'arm64')), ['Lume-2.0.0-arm64.dmg'])
  assert.deepEqual(file.filter((nome) => fileAdatto(nome, 'win32', 'x64')), ['Lume-2.0.0-setup.exe'])
  assert.deepEqual(file.filter((nome) => fileAdatto(nome, 'darwin', 'x64')), [])
})

/**
 * A minimal mDNS packet with one question.
 *
 * @param nome Name asked for, such as `lume.local`.
 * @param tipo Record type: 1 is an IPv4 address, 28 an IPv6 one.
 * @param risposta True to mark the packet as an answer.
 */
function domanda(nome: string, tipo = 1, risposta = false): Uint8Array {
  const pezzi = nome.split('.').flatMap((parte) => [parte.length, ...Buffer.from(parte)])
  return new Uint8Array([0, 0, risposta ? 0x84 : 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, ...pezzi, 0, 0, tipo, 0, 1])
}

test('lume.local risponde solo a chi chiede il suo indirizzo', () => {
  assert.ok(chiedeIndirizzo(domanda('Lume.local'), 'lume.local'))
  assert.ok(!chiedeIndirizzo(domanda('altro.local'), 'lume.local'))
  assert.ok(!chiedeIndirizzo(domanda('lume.local', 28), 'lume.local'))
  assert.ok(!chiedeIndirizzo(domanda('lume.local', 1, true), 'lume.local'))
  // Two questions, the second pointing back to the «local» of the first, as phones do.
  const prima = domanda('altro.local')
  const doppia = new Uint8Array([...prima, 4, ...Buffer.from('lume'), 0xc0, 12 + 6, 0, 1, 0, 1])
  doppia[5] = 2
  assert.ok(chiedeIndirizzo(doppia, 'lume.local'))
  // A broken packet crashes nothing, not even a pointer to itself.
  assert.ok(!chiedeIndirizzo(new Uint8Array([0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0xc0, 12]), 'lume.local'))
  assert.ok(!chiedeIndirizzo(new Uint8Array([1, 2, 3]), 'lume.local'))
})

test('la risposta porta il nome e l’indirizzo', () => {
  const risposta = rispostaIndirizzo('lume.local', '192.168.1.40')
  assert.equal(risposta[2], 0x84)
  assert.equal(risposta[7], 1)
  assert.ok(Buffer.from(risposta).includes(Buffer.from('\x04lume\x05local\x00', 'latin1')))
  assert.deepEqual([...risposta.slice(-6)], [0, 4, 192, 168, 1, 40])
})

// Checks the list of other computers (`shared/peers.ts`): only addresses of the house get in.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { PEERS_MAX } from '../src/shared/limits'
import { normalizePeers, peerAddress, peerLink } from '../src/shared/peers'

test('an address of the house is cleaned up, anything else is refused', () => {
  assert.equal(peerAddress('http://Lume-Studio.local:8787/'), 'lume-studio.local:8787')
  assert.equal(peerAddress('192.168.1.20'), '192.168.1.20')
  assert.equal(peerAddress('10.0.0.5:9000'), '10.0.0.5:9000')
  assert.equal(peerAddress('172.20.1.1'), '172.20.1.1')
  for (const bad of [
    'example.com',
    'lume.local.evil.com',
    '8.8.8.8',
    '172.32.0.1',
    '192.168.1.300',
    'https://lume.local',
    'lume.local:99999',
    'lume.local/path',
    '',
    42
  ])
    assert.equal(peerAddress(bad), '', String(bad))
})

test('the list drops bad entries and repeats, and stops at the limit', () => {
  const list = normalizePeers([
    { name: 'Studio', address: 'lume-studio.local' },
    { name: 'Again', address: 'LUME-STUDIO.local' },
    { name: 'Bad', address: 'example.com' },
    { address: '192.168.1.9' },
    'not an object'
  ])
  assert.deepEqual(list, [
    { name: 'Studio', address: 'lume-studio.local' },
    { name: '192.168.1.9', address: '192.168.1.9' }
  ])
  const many = Array.from({ length: 12 }, (_, i) => ({ name: `n${i}`, address: `192.168.1.${i + 1}` }))
  assert.equal(normalizePeers(many).length, PEERS_MAX)
  assert.deepEqual(normalizePeers('x'), [])
})

test('the link uses the page port when the address has none', () => {
  assert.equal(peerLink({ name: 'a', address: 'lume-a.local' }, '8788'), 'http://lume-a.local:8788/')
  assert.equal(peerLink({ name: 'a', address: 'lume-a.local:9000' }, '8788'), 'http://lume-a.local:9000/')
  assert.equal(peerLink({ name: 'a', address: 'lume-a.local' }, ''), 'http://lume-a.local:8787/')
})

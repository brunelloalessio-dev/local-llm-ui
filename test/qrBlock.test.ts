// The «qr» block of an answer (`shared/qrBlock.ts`): the model writes the content, Fioca writes the code.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { parseQrBlock } from '../src/shared/qrBlock'

test('a text or a link becomes the content of the code', () => {
  assert.deepEqual(parseQrBlock('{"testo": "https://example.com"}'), {
    content: 'https://example.com',
    title: 'https://example.com'
  })
})

test('a Wi-Fi network is written as phones read it, with its special characters escaped', () => {
  assert.deepEqual(parseQrBlock('{"wifi": {"nome": "Casa;5G", "password": "a:b\\\\c"}}'), {
    content: 'WIFI:T:WPA;S:Casa\\;5G;P:a\\:b\\\\c;;',
    title: 'Casa;5G',
    wifi: true
  })
  assert.equal(parseQrBlock('{"wifi": {"nome": "Ospiti"}}')?.content, 'WIFI:T:nopass;S:Ospiti;;')
})

test('anything else is not a code', () => {
  assert.equal(parseQrBlock('non è json'), null)
  assert.equal(parseQrBlock('{"testo": ""}'), null)
  assert.equal(parseQrBlock(`{"testo": "${'x'.repeat(2000)}"}`), null)
  assert.equal(parseQrBlock('{"wifi": {"password": "x"}}'), null)
})

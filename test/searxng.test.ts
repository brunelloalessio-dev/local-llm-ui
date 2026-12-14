// The SearXNG address typed in Settings (`shared/searxng.ts`) and its check on the way in.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { receivedSettings } from '../src/shared/requests'
import { searxngAddress } from '../src/shared/searxng'

test('only an http or https address is kept, with no trailing slash', () => {
  assert.equal(searxngAddress(' http://192.168.1.5:8080/ '), 'http://192.168.1.5:8080')
  assert.equal(searxngAddress('https://s.example/searx'), 'https://s.example/searx')
  assert.equal(searxngAddress('file:///etc/passwd'), '')
  assert.equal(searxngAddress('javascript:alert(1)'), '')
  assert.equal(searxngAddress('non un indirizzo'), '')
  assert.equal(searxngAddress(42), '')
})

test('the request check accepts a text and refuses anything else', () => {
  assert.equal(receivedSettings({ searxngUrl: 'http://casa:8080' }).searxngUrl, 'http://casa:8080')
  assert.equal('searxngUrl' in receivedSettings({ searxngUrl: 5 }), false)
})

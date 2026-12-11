import { test } from 'node:test'
import assert from 'node:assert/strict'
import { httpsUse, parseStatus, tailscaleInfo } from '../src/shared/tailscale'

const free = { use: 'free', funnel: false } as const
const running = JSON.stringify({
  BackendState: 'Running',
  Self: { DNSName: 'Mac-di-Alessio.tail1234.ts.net.' },
  CertDomains: ['mac-di-alessio.tail1234.ts.net']
})

test('reads a running status with HTTPS allowed', () => {
  assert.deepEqual(parseStatus(running), { running: true, dnsName: 'mac-di-alessio.tail1234.ts.net', httpsOn: true })
})

test('a status that is not JSON gives null', () => {
  assert.equal(parseStatus('not json'), null)
  assert.equal(parseStatus('{"x":1}'), null)
})

test('signed out, no HTTPS, ready and on are told apart', () => {
  assert.equal(tailscaleInfo(null, free).kind, 'signedOut')
  assert.equal(tailscaleInfo(parseStatus('{"BackendState":"NeedsLogin"}'), free).kind, 'signedOut')
  assert.equal(
    tailscaleInfo(parseStatus(running.replace('mac-di-alessio.tail1234.ts.net"]', '"]').replace('[""]', '[]')), free)
      .kind,
    'noHttps'
  )
  assert.equal(tailscaleInfo(parseStatus(running), free).kind, 'ready')
  const on = tailscaleInfo(parseStatus(running), { use: 'fioca', funnel: false })
  assert.equal(on.kind, 'on')
  assert.equal(on.address, 'https://mac-di-alessio.tail1234.ts.net')
})

test("443 is free, Fioca's, or someone else's", () => {
  const serve = (proxy: string, extra = {}): string =>
    JSON.stringify({
      TCP: { '443': { HTTPS: true } },
      Web: { 'mac.ts.net:443': { Handlers: { '/': { Proxy: proxy } } } },
      ...extra
    })
  assert.equal(httpsUse('{}', 8787).use, 'free')
  assert.equal(httpsUse(serve('http://127.0.0.1:8787'), 8787).use, 'fioca')
  assert.equal(httpsUse(serve('http://127.0.0.1:8787/'), 8787).use, 'fioca')
  assert.equal(httpsUse(serve('http://127.0.0.1:3000'), 8787).use, 'other')
  assert.equal(httpsUse(serve('http://127.0.0.1:87870'), 8787).use, 'other')
  assert.equal(httpsUse(serve('http://example.com:8787'), 8787).use, 'other')
})

test('Funnel on 443 is told', () => {
  const text = JSON.stringify({
    Web: { 'mac.ts.net:443': { Handlers: { '/': { Proxy: 'http://127.0.0.1:8787' } } } },
    AllowFunnel: { 'mac.ts.net:443': true }
  })
  assert.deepEqual(httpsUse(text, 8787), { use: 'fioca', funnel: true })
})

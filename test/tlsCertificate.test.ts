// The certificate the server makes for itself: Node and TLS accept it, and it stays the same.
import assert from 'node:assert/strict'
import { X509Certificate } from 'node:crypto'
import { readFileSync, writeFileSync } from 'node:fs'
import { createServer } from 'node:https'
import type { AddressInfo } from 'node:net'
import { join } from 'node:path'
import { test } from 'node:test'
import { connect } from 'node:tls'
import { app } from 'electron'
import { fingerprintOf, makeIdentity, serverIdentity } from '../src/main/tlsCertificate'

test('the certificate is well made, signed by its own key, and lasts', () => {
  const cert = new X509Certificate(makeIdentity(new Date('2026-12-22T10:00:00Z')).cert)
  assert.equal(cert.subject, 'CN=Fioca')
  assert.ok(cert.verify(cert.publicKey))
  assert.equal(new Date(cert.validFrom).toISOString(), '2026-12-21T10:00:00.000Z')
  assert.equal(new Date(cert.validTo).getUTCFullYear(), 2046)
  // From 2050 on the date is written in another way.
  assert.equal(new Date(new X509Certificate(makeIdentity(new Date('2045-01-01')).cert).validTo).getUTCFullYear(), 2064)
})

test('a TLS connection shows the same fingerprint', async () => {
  const identity = makeIdentity()
  const server = createServer(identity, (_req, res) => res.end('ok'))
  await new Promise<void>((ready) => server.listen(0, '127.0.0.1', ready))
  const seen = await new Promise<string>((resolve, reject) => {
    const socket = connect(
      { port: (server.address() as AddressInfo).port, host: '127.0.0.1', rejectUnauthorized: false },
      () => {
        resolve(fingerprintOf(socket.getPeerCertificate().raw))
        socket.destroy()
      }
    )
    socket.on('error', reject)
  })
  server.close()
  assert.equal(seen, fingerprintOf(identity.cert))
  assert.match(seen, /^[0-9a-f]{64}$/)
})

test('the identity is kept locked, and one that cannot be opened is not replaced', () => {
  const first = serverIdentity()
  assert.ok(first)
  assert.deepEqual(serverIdentity(), first)
  const file = join(app.getPath('userData'), 'server-identity.bin')
  assert.doesNotMatch(readFileSync(file, 'latin1'), /PRIVATE KEY/)
  writeFileSync(file, 'rovinato')
  assert.equal(serverIdentity(), null)
  assert.equal(readFileSync(file, 'utf8'), 'rovinato')
})

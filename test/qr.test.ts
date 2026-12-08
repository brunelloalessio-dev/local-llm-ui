// Checks where the QR code for the phone leads and how it is drawn (`shared/qr.ts`).
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { qrTarget, qrDrawing, QR_MARGIN, PAGE_HOST } from '../src/shared/qr'
import type { RemoteInfo } from '../src/shared/types'

// A made-up access key and network.
const KEY = 'eyJ1cmwiOiJodHRwOi8vMTkyLjE2OC4xLjIwOjg3ODciLCJ0b2tlbiI6IjAxMjM0NTY3ODlhYmNkZWYwMTIzNDU2Nzg5YWJjZGVmIn0'
const network: RemoteInfo = {
  role: 'host',
  indirizzo: 'http://192.168.1.20:8787',
  nome: 'http://lume.local:8787',
  lanLink: `http://192.168.1.20:8787/#accesso=${KEY}`,
  errore: null
}

test('the QR leads where the written steps lead', () => {
  assert.equal(qrTarget('aperta', 'iphone', network)?.link, 'http://lume.local:8787')
  // The test copy does not have the lume.local name.
  assert.equal(qrTarget('aperta', 'iphone', { ...network, nome: null })?.link, 'http://192.168.1.20:8787')
  assert.deepEqual(qrTarget('aperta', 'android', network), {
    link: `https://${PAGE_HOST}`,
    indirizzo: PAGE_HOST,
    conCodice: false
  })
})

test('with the code the QR carries the link with the key, which is not written below', () => {
  for (const phone of ['iphone', 'android'] as const) {
    const target = qrTarget('codice', phone, network)
    assert.equal(target?.link, network.lanLink)
    assert.equal(target?.indirizzo, 'http://192.168.1.20:8787')
    assert.equal(target?.conCodice, true)
  }
})

test('no QR when the phone cannot get in', () => {
  assert.equal(qrTarget('nessuno', 'iphone', network), null)
  assert.equal(qrTarget('aperta', 'iphone', null), null)
  // With no network the name is there anyway, but leads nowhere.
  assert.equal(qrTarget('aperta', 'iphone', { ...network, indirizzo: null, lanLink: null }), null)
  assert.equal(qrTarget('aperta', 'android', { ...network, indirizzo: null }), null)
  assert.equal(qrTarget('aperta', 'iphone', { ...network, errore: 'La porta 8787 è occupata.' }), null)
  assert.equal(qrTarget('codice', 'iphone', { ...network, lanLink: null }), null)
  // What another device receives.
  assert.equal(qrTarget('codice', 'iphone', { role: 'client', lanLink: null }), null)
})

/**
 * Reads the drawing back.
 *
 * @param text What the QR holds.
 * @returns Side in squares and the dark ones, as "x,y".
 */
function readSquares(text: string) {
  const { lato: side, tracciato: path } = qrDrawing(text)
  const dark = new Set([...path.matchAll(/M(\d+) (\d+)h1v1h-1z/g)].map((match) => `${match[1]},${match[2]}`))
  return { side, dark }
}

test('the drawing has the light margin and the three corners readers look for', () => {
  assert.equal(QR_MARGIN, 4)
  for (const text of ['http://lume.local:8787', network.lanLink!]) {
    const { side, dark } = readSquares(text)
    // A QR is 21 squares wide, then four more for each size up.
    assert.equal((side - 2 * QR_MARGIN - 21) % 4, 0)
    for (const point of dark) {
      for (const value of point.split(',').map(Number)) assert.ok(value >= QR_MARGIN && value < side - QR_MARGIN, point)
    }
    const far = side - QR_MARGIN - 7
    for (const [x0, y0] of [
      [QR_MARGIN, QR_MARGIN],
      [far, QR_MARGIN],
      [QR_MARGIN, far]
    ]) {
      for (let y = 0; y < 7; y++) {
        for (let x = 0; x < 7; x++) {
          const ring = Math.max(Math.abs(x - 3), Math.abs(y - 3))
          assert.equal(dark.has(`${x0 + x},${y0 + y}`), ring !== 2, `angolo ${x0},${y0}: ${x},${y}`)
        }
      }
    }
  }
})

test('a link with the code, which is longer, fits', () => {
  assert.ok(readSquares(network.lanLink!).side > readSquares('http://lume.local:8787').side)
})

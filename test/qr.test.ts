import assert from 'node:assert/strict'
import { test } from 'node:test'
import { destinazioneQR, disegnoQR, MARGINE, PAGINA } from '../src/shared/qr'
import type { RemoteInfo } from '../src/shared/types'

const CHIAVE = 'eyJ1cmwiOiJodHRwOi8vMTkyLjE2OC4xLjIwOjg3ODciLCJ0b2tlbiI6IjAxMjM0NTY3ODlhYmNkZWYwMTIzNDU2Nzg5YWJjZGVmIn0'
const rete: RemoteInfo = {
  role: 'host',
  indirizzo: 'http://192.168.1.20:8787',
  nome: 'http://lume.local:8787',
  lanLink: `http://192.168.1.20:8787/#accesso=${CHIAVE}`,
  errore: null
}

test('il QR porta dove portano i passi scritti', () => {
  assert.equal(destinazioneQR('aperta', 'iphone', rete)?.link, 'http://lume.local:8787')
  // La copia di prova non ha il nome lume.local.
  assert.equal(destinazioneQR('aperta', 'iphone', { ...rete, nome: null })?.link, 'http://192.168.1.20:8787')
  assert.deepEqual(destinazioneQR('aperta', 'android', rete), { link: `https://${PAGINA}`, indirizzo: PAGINA, conCodice: false })
})

test('con il codice il QR porta il link con la chiave, che sotto non si scrive', () => {
  for (const telefono of ['iphone', 'android'] as const) {
    const destinazione = destinazioneQR('codice', telefono, rete)
    assert.equal(destinazione?.link, rete.lanLink)
    assert.equal(destinazione?.indirizzo, 'http://192.168.1.20:8787')
    assert.equal(destinazione?.conCodice, true)
  }
})

test('niente QR quando il telefono non può entrare', () => {
  assert.equal(destinazioneQR('nessuno', 'iphone', rete), null)
  assert.equal(destinazioneQR('aperta', 'iphone', null), null)
  // Senza rete il nome c'è lo stesso, ma non porta da nessuna parte.
  assert.equal(destinazioneQR('aperta', 'iphone', { ...rete, indirizzo: null, lanLink: null }), null)
  assert.equal(destinazioneQR('aperta', 'android', { ...rete, indirizzo: null }), null)
  assert.equal(destinazioneQR('aperta', 'iphone', { ...rete, errore: 'La porta 8787 è occupata.' }), null)
  assert.equal(destinazioneQR('codice', 'iphone', { ...rete, lanLink: null }), null)
  // Quello che riceve un altro dispositivo.
  assert.equal(destinazioneQR('codice', 'iphone', { role: 'client', lanLink: null }), null)
})

function quadratini(testo: string) {
  const { lato, tracciato } = disegnoQR(testo)
  const scuri = new Set([...tracciato.matchAll(/M(\d+) (\d+)h1v1h-1z/g)].map((trovato) => `${trovato[1]},${trovato[2]}`))
  return { lato, scuri }
}

test('il disegno ha il margine chiaro e i tre angoli che i lettori cercano', () => {
  assert.equal(MARGINE, 4)
  for (const testo of ['http://lume.local:8787', rete.lanLink!]) {
    const { lato, scuri } = quadratini(testo)
    // Un QR ha 21 quadratini di lato, poi quattro in più per ogni misura.
    assert.equal((lato - 2 * MARGINE - 21) % 4, 0)
    for (const punto of scuri) {
      for (const valore of punto.split(',').map(Number)) assert.ok(valore >= MARGINE && valore < lato - MARGINE, punto)
    }
    const fine = lato - MARGINE - 7
    for (const [x0, y0] of [[MARGINE, MARGINE], [fine, MARGINE], [MARGINE, fine]]) {
      for (let y = 0; y < 7; y++) {
        for (let x = 0; x < 7; x++) {
          const anello = Math.max(Math.abs(x - 3), Math.abs(y - 3))
          assert.equal(scuri.has(`${x0 + x},${y0 + y}`), anello !== 2, `angolo ${x0},${y0}: ${x},${y}`)
        }
      }
    }
  }
})

test('un link con il codice, più lungo, ci sta', () => {
  assert.ok(quadratini(rete.lanLink!).lato > quadratini('http://lume.local:8787').lato)
})

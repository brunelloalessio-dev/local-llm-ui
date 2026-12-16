import assert from 'node:assert/strict'
import { test } from 'node:test'
import { cancelRows } from '../src/shared/cancelBy'

const now = new Date(2026, 11, 16)
const label = (notice: string, expiry: string) => `${notice} / ${expiry}`
const doc = (text: string) => ({ id: 'd', name: 'polizza.pdf', text, addedAt: 1 })
const due = (text: string) => cancelRows([doc(text)], now, label).map((row) => [row.due, row.what])

test('the last day is the notice before the end, even for an end far ahead', () => {
  assert.deepEqual(due('La polizza scade il 15 marzo 2027.\nDisdetta con preavviso di almeno 60 (sessanta) giorni.'), [
    ['14/01/2027', '60 giorni / 15/03/2027']
  ])
  assert.deepEqual(due('The lease ends on 30/04/2027. Three months’ notice: give notice of 3 months.'), [
    ['30/01/2027', '3 months / 30/04/2027']
  ])
})

test('nothing is guessed: two ends, two notices, a past day or one too far give no row', () => {
  assert.deepEqual(due('Scadenza 15/03/2027. Rinnovo 15/03/2028. Preavviso di 60 giorni.'), [])
  assert.deepEqual(due('Scadenza 15/03/2027. Preavviso di 60 giorni. Recesso con 30 giorni.'), [])
  assert.deepEqual(due('Scadenza 01/01/2027. Preavviso di 60 giorni.'), [])
  assert.deepEqual(due('Scadenza 15/09/2027. Preavviso di 60 giorni.'), [])
  assert.deepEqual(due('Preavviso di 60 giorni.'), [])
})

test('a right of withdrawal from the signature is no notice', () => {
  assert.deepEqual(due('Scadenza 15/03/2027. Diritto di recesso entro 14 giorni dalla firma.'), [])
})

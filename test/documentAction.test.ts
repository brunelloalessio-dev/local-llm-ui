import assert from 'node:assert/strict'
import { test } from 'node:test'
import { documentActionOf } from '../src/shared/documentAction'

test('a contract, a receipt and a letter each get their request', () => {
  assert.equal(documentActionOf('polizza_casa.pdf', 'Assicurazione'), 'dates')
  assert.equal(documentActionOf('scansione.pdf', 'DOCUMENTO COMMERCIALE\nTotale 12,50'), 'sum')
  assert.equal(documentActionOf('lettera.pdf', 'Gentile cliente, le scriviamo…'), 'todo')
  assert.equal(documentActionOf('appunti.txt', 'idee per le vacanze'), null)
})

test('a contract that names a receipt stays a contract', () => {
  assert.equal(documentActionOf('a.pdf', 'Il contratto prevede una ricevuta per ogni pagamento.'), 'dates')
})

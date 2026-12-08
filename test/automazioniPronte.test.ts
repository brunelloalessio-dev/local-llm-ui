// Checks the ready-made automations: what they hold, that turning one on does not run it at once,
// and when they appear in the list of suggestions.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { creaServizio } from '../src/main/servizio'
import { eliminaAutomazione, getAutomazioni, loadStore, salvaAutomazione } from '../src/main/store'
import {
  appuntamento,
  GIA_PRONTE,
  ID_DIGEST,
  MAX_AUTOMAZIONI,
  normalizzaAutomazione,
  pronteDaMostrare,
  rigaPronta
} from '../src/shared/automazioni'

loadStore()

const [notizie, settimana] = GIA_PRONTE
/** A moment in December 2026, where the 7th is a Monday. */
const il = (giorno: number, ore: number, minuti = 0) => new Date(2026, 11, giorno, ore, minuti)
/** Ids of the ready-made automations still offered. */
const inElenco = () => pronteDaMostrare(getAutomazioni()).map((pronta) => pronta.id)

test('le due pronte si salvano così come sono, spente finché non le si tocca', () => {
  assert.deepEqual(
    GIA_PRONTE.map(({ nome, ora, giorni, webSearch, attiva }) => ({ nome, ora, giorni, webSearch, attiva })),
    [
      { nome: 'Notizie a pranzo', ora: '12:30', giorni: [0, 1, 2, 3, 4, 5, 6], webSearch: true, attiva: false },
      { nome: 'La mia settimana', ora: '07:00', giorni: [1], webSearch: false, attiva: false }
    ]
  )
  // Nothing is lost going through the checks: no name too long and no field written wrong.
  for (const pronta of GIA_PRONTE) assert.deepEqual(normalizzaAutomazione(pronta), { ...pronta, dal: 0, esito: undefined })
  assert.equal(new Set([ID_DIGEST, ...GIA_PRONTE.map((pronta) => pronta.id)]).size, GIA_PRONTE.length + 1)
  assert.match(settimana.richiesta, /ricordi di me/)
  assert.match(settimana.richiesta, /non inventare impegni/)
  assert.equal(rigaPronta(notizie), 'Pronta: tocca la candela')
  assert.equal(rigaPronta(settimana), 'Pronta · ogni lunedì')
})

test('accesa dopo l’ora di oggi, una pronta non parte subito', () => {
  const pranzo = salvaAutomazione({ ...notizie, attiva: true }, il(7, 14))!
  assert.equal(pranzo.id, notizie.id)
  assert.equal(appuntamento(pranzo, il(7, 14)), null)
  assert.deepEqual(appuntamento(pranzo, il(8, 12, 30)), il(8, 12, 30))

  const lunedi = salvaAutomazione({ ...settimana, attiva: true }, il(7, 9))!
  assert.equal(appuntamento(lunedi, il(7, 9)), null)
  assert.equal(appuntamento(lunedi, il(8, 7)), null)
  assert.deepEqual(appuntamento(lunedi, il(14, 7)), il(14, 7))
  for (const pronta of GIA_PRONTE) eliminaAutomazione(pronta.id)
})

test('salvata sparisce dalle pronte, anche con un altro nome, ed eliminata ci torna', () => {
  assert.deepEqual(inElenco(), [notizie.id, settimana.id])
  const servizio = creaServizio(() => {})
  servizio.salvaAutomazione({ ...notizie, attiva: true }, { remoto: false })
  assert.deepEqual(inElenco(), [settimana.id])
  salvaAutomazione({ ...notizie, nome: 'Il mio pranzo', ora: '13:00' })
  assert.deepEqual(inElenco(), [settimana.id])
  assert.equal(getAutomazioni().filter((a) => a.id === notizie.id).length, 1)
  eliminaAutomazione(notizie.id)
  assert.deepEqual(inElenco(), [notizie.id, settimana.id])
})

test('con venti automazioni una pronta non si aggiunge', () => {
  for (let n = getAutomazioni().length; n < MAX_AUTOMAZIONI; n += 1) {
    assert.ok(salvaAutomazione({ ...notizie, id: `altra-${n}`, attiva: false }))
  }
  assert.equal(salvaAutomazione({ ...settimana, attiva: true }), null)
  assert.equal(getAutomazioni().length, MAX_AUTOMAZIONI)
  assert.ok(inElenco().includes(settimana.id))
})

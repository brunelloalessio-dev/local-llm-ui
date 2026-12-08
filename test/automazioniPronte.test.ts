// Checks the ready-made automations: what they hold, that turning one on does not run it at once,
// and when they appear in the list of suggestions.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { creaServizio } from '../src/main/servizio'
import { eliminaAutomazione, getAutomazioni, loadStore, salvaAutomazione } from '../src/main/store'
import {
  dueTime,
  READY_AUTOMATIONS,
  DIGEST_ID,
  MAX_AUTOMATIONS,
  normalizeAutomation,
  readyToShow,
  readyLine
} from '../src/shared/automations'

loadStore()

const [notizie, settimana] = READY_AUTOMATIONS
/** A moment in December 2026, where the 7th is a Monday. */
const il = (giorno: number, ore: number, minuti = 0) => new Date(2026, 11, giorno, ore, minuti)
/** Ids of the ready-made automations still offered. */
const inElenco = () => readyToShow(getAutomazioni()).map((pronta) => pronta.id)

test('le due pronte si salvano così come sono, spente finché non le si tocca', () => {
  assert.deepEqual(
    READY_AUTOMATIONS.map(({ nome, ora, giorni, webSearch, attiva }) => ({ nome, ora, giorni, webSearch, attiva })),
    [
      { nome: 'Notizie a pranzo', ora: '12:30', giorni: [0, 1, 2, 3, 4, 5, 6], webSearch: true, attiva: false },
      { nome: 'La mia settimana', ora: '07:00', giorni: [1], webSearch: false, attiva: false }
    ]
  )
  // Nothing is lost going through the checks: no name too long and no field written wrong.
  for (const pronta of READY_AUTOMATIONS) assert.deepEqual(normalizeAutomation(pronta), { ...pronta, dal: 0, esito: undefined })
  assert.equal(new Set([DIGEST_ID, ...READY_AUTOMATIONS.map((pronta) => pronta.id)]).size, READY_AUTOMATIONS.length + 1)
  assert.match(settimana.richiesta, /ricordi di me/)
  assert.match(settimana.richiesta, /non inventare impegni/)
  assert.equal(readyLine(notizie), 'Pronta: tocca la candela')
  assert.equal(readyLine(settimana), 'Pronta · ogni lunedì')
})

test('accesa dopo l’ora di oggi, una pronta non parte subito', () => {
  const pranzo = salvaAutomazione({ ...notizie, attiva: true }, il(7, 14))!
  assert.equal(pranzo.id, notizie.id)
  assert.equal(dueTime(pranzo, il(7, 14)), null)
  assert.deepEqual(dueTime(pranzo, il(8, 12, 30)), il(8, 12, 30))

  const lunedi = salvaAutomazione({ ...settimana, attiva: true }, il(7, 9))!
  assert.equal(dueTime(lunedi, il(7, 9)), null)
  assert.equal(dueTime(lunedi, il(8, 7)), null)
  assert.deepEqual(dueTime(lunedi, il(14, 7)), il(14, 7))
  for (const pronta of READY_AUTOMATIONS) eliminaAutomazione(pronta.id)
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
  for (let n = getAutomazioni().length; n < MAX_AUTOMATIONS; n += 1) {
    assert.ok(salvaAutomazione({ ...notizie, id: `altra-${n}`, attiva: false }))
  }
  assert.equal(salvaAutomazione({ ...settimana, attiva: true }), null)
  assert.equal(getAutomazioni().length, MAX_AUTOMATIONS)
  assert.ok(inElenco().includes(settimana.id))
})

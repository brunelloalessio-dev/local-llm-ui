// Checks when an automation runs, retries and catches up, and how saved ones are cleaned
// (`shared/automazioni.ts`).
import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  appuntamento,
  automazioneDalDigest,
  daSalvare,
  MAX_AUTOMAZIONI,
  normalizzaAutomazione,
  normalizzaAutomazioni,
  nuovoTentativo,
  prossimaDaEseguire,
  type Automazione
} from '../src/shared/automazioni'
import { daFare, orario } from '../src/shared/digest'

// Daylight saving time must be tried where it exists: GitHub runs in UTC.
process.env.TZ = 'Europe/Rome'

/** A moment in December 2026, where the 7th is a Monday. */
const il = (giorno: number, ore: number, minuti = 0) => new Date(2026, 11, giorno, ore, minuti)
const TUTTI = [0, 1, 2, 3, 4, 5, 6]

/**
 * An automation that is on, every day at 12:30.
 *
 * @param altro Fields to change.
 */
function automazione(altro: Partial<Automazione> = {}): Automazione {
  return {
    id: 'a',
    nome: 'Notizie a pranzo',
    richiesta: 'Le notizie di oggi.',
    ora: '12:30',
    giorni: TUTTI,
    quadernoId: '',
    webSearch: true,
    mode: 'chat',
    attiva: true,
    dal: 0,
    ...altro
  }
}

test('tocca all’ora scelta e si recupera entro 8 ore', () => {
  const a = automazione()
  assert.equal(appuntamento(a, il(7, 12, 29)), null)
  assert.deepEqual(appuntamento(a, il(7, 12, 30)), il(7, 12, 30))
  assert.deepEqual(appuntamento(a, il(7, 20, 30)), il(7, 12, 30))
  assert.equal(appuntamento(a, il(7, 20, 31)), null)
  assert.equal(appuntamento({ ...a, attiva: false }, il(7, 13)), null)
})

test('tre tentativi, a un quarto d’ora l’uno dall’altro', () => {
  let a = automazione()
  for (const [minuti, numero] of [[30, 1], [45, 2], [60, 3]]) {
    const adesso = il(7, 12, minuti)
    const previsto = appuntamento(a, adesso)!
    a = { ...a, esito: nuovoTentativo(a, previsto, adesso) }
    assert.equal(a.esito!.tentativi, numero)
    assert.equal(appuntamento(a, il(7, 12, minuti + 14)), null)
  }
  assert.equal(appuntamento(a, il(7, 14)), null)
  assert.ok(appuntamento(a, il(8, 12, 30)))
  assert.equal(appuntamento({ ...a, esito: { ...a.esito!, tentativi: 1, fatto: true } }, il(7, 14)), null)
})

test('dopo mezzanotte recupera quella di ieri, senza saltare quella di stasera', () => {
  const lunedi = automazione({ ora: '23:00', giorni: [1] })
  const previsto = appuntamento(lunedi, il(8, 2))!
  assert.deepEqual(previsto, il(7, 23))
  const esito = { ...nuovoTentativo(lunedi, previsto, il(8, 2)), fatto: true }
  assert.equal(esito.giorno, '2026-12-07')
  assert.equal(appuntamento({ ...lunedi, esito }, il(8, 2, 30)), null)
  assert.ok(appuntamento({ ...lunedi, giorni: TUTTI, esito }, il(8, 23)))
  assert.equal(appuntamento(lunedi, il(8, 7, 1)), null)

  // An attempt made before midnight still counts after it.
  const male = { giorno: '2026-12-07', tentativi: 2, fatto: false, quando: il(7, 23, 50).getTime() }
  assert.equal(appuntamento({ ...lunedi, esito: male }, il(8, 0)), null)
  assert.equal(nuovoTentativo({ ...lunedi, esito: male }, il(7, 23), il(8, 0, 5)).tentativi, 3)
  assert.ok(appuntamento({ ...lunedi, esito: male }, il(8, 0, 5)))
})

test('nei giorni non scelti non parte', () => {
  const lunedi = automazione({ ora: '07:00', giorni: [1] })
  assert.ok(appuntamento(lunedi, il(7, 7)))
  assert.equal(appuntamento(lunedi, il(8, 7)), null)
  // The day that counts is that of the appointment, not the one in which it is caught up.
  assert.equal(appuntamento({ ...lunedi, ora: '23:00', giorni: [2] }, il(8, 2)), null)
})

test('un’ora già passata quando si crea, si cambia o si riaccende aspetta la prossima volta', () => {
  const nuova = daSalvare(automazione(), undefined, il(7, 14))
  assert.equal(appuntamento(nuova, il(7, 14)), null)
  assert.ok(appuntamento(nuova, il(8, 12, 30)))
  // The time of the current minute, instead, does run.
  assert.ok(appuntamento(daSalvare(automazione(), undefined, new Date(2026, 11, 7, 12, 30, 40)), il(7, 12, 31)))

  const prima = automazione({ dal: 5, esito: { giorno: '2026-12-06', tentativi: 1, fatto: true, quando: 1 } })
  const adesso = il(7, 14)
  const rinominata = daSalvare({ ...prima, nome: 'Altro', dal: 999, esito: undefined }, prima, adesso)
  assert.deepEqual({ dal: rinominata.dal, esito: rinominata.esito }, { dal: 5, esito: prima.esito })
  assert.equal(daSalvare({ ...prima, attiva: false }, prima, adesso).dal, 5)
  assert.equal(daSalvare({ ...prima, ora: '09:00' }, prima, adesso).dal, adesso.getTime())
  assert.equal(daSalvare({ ...prima, giorni: [1] }, prima, adesso).dal, adesso.getTime())
  assert.equal(daSalvare(prima, { ...prima, attiva: false }, adesso).dal, adesso.getTime())
})

// With no daylight saving time in this zone there is nothing to try.
const senzaOraLegale = new Date(2027, 0, 1).getTimezoneOffset() === new Date(2027, 6, 1).getTimezoneOffset()

test('col cambio dell’ora parte una volta sola', { skip: senzaOraLegale }, () => {
  const notte = automazione({ ora: '02:30' })
  // 28 March 2027: 02:30 does not exist, it runs at 03:30.
  assert.equal(appuntamento(notte, new Date(2027, 2, 28, 1, 59)), null)
  assert.equal(appuntamento(notte, new Date(2027, 2, 28, 3, 30))?.getDate(), 28)
  // The 23-hour day does not move the catch-up of the one of the evening before.
  assert.deepEqual(appuntamento(automazione({ ora: '23:00' }), new Date(2027, 2, 28, 7)), new Date(2027, 2, 27, 23))

  // 31 October 2027: 02:30 happens twice.
  const prima = new Date('2027-10-31T02:30:00+02:00')
  const seconda = new Date('2027-10-31T02:30:00+01:00')
  const previsto = appuntamento(notte, prima)!
  const esito = { ...nuovoTentativo(notte, previsto, prima), fatto: true }
  assert.equal(appuntamento({ ...notte, esito }, seconda), null)
})

test('quando ne toccano più d’una sceglie quella che aspetta da più tempo', () => {
  const tarda = automazione({ id: 'tarda', ora: '08:00' })
  const presto = automazione({ id: 'presto', ora: '07:00' })
  const ieri = automazione({ id: 'ieri', ora: '23:00' })
  // Id of the automation that would run now.
  const scelta = (lista: Automazione[], adesso: Date) => prossimaDaEseguire(lista, adesso)?.automazione.id
  assert.equal(scelta([tarda, presto], il(8, 9)), 'presto')
  assert.equal(scelta([tarda, presto, ieri], il(8, 6)), 'ieri')
  assert.equal(scelta([tarda, { ...tarda, id: 'gemella' }], il(8, 9)), 'tarda')
  // One that failed waits its quarter of an hour and meanwhile the others go.
  const male = { ...presto, esito: nuovoTentativo(presto, il(8, 7), il(8, 9)) }
  assert.equal(scelta([tarda, male], il(8, 9, 5)), 'tarda')
  assert.equal(prossimaDaEseguire([], il(8, 9)), null)
})

test('pulisce quello che arriva dal disco o da fuori', () => {
  const buona = automazione({ esito: { giorno: '2026-12-07', tentativi: 1, fatto: true, quando: 1 } })
  assert.deepEqual(normalizzaAutomazione(JSON.parse(JSON.stringify(buona))), buona)
  for (const rotta of [null, 'x', { ...buona, id: '' }, { ...buona, richiesta: '  ' }, { ...buona, ora: '25:00' }, { ...buona, giorni: [7, '1'] }]) {
    assert.equal(normalizzaAutomazione(rotta), null)
  }
  const pulita = normalizzaAutomazione({
    id: 'b',
    nome: '  La   mia\nsettimana ',
    richiesta: 'x'.repeat(9000),
    ora: '07:00',
    giorni: [5, 1, 1, 9],
    mode: 'altro',
    attiva: 'sì',
    esito: { giorno: 'ieri' },
    inPiu: true
  })!
  assert.deepEqual(
    { ...pulita, richiesta: pulita.richiesta.length },
    { ...automazione(), id: 'b', nome: 'La mia settimana', richiesta: 4000, ora: '07:00', giorni: [1, 5], attiva: false, esito: undefined }
  )
  const tante = Array.from({ length: 30 }, (_, n) => automazione({ id: String(n) }))
  assert.equal(normalizzaAutomazioni([buona, buona, null, ...tante]).length, MAX_AUTOMAZIONI)
  assert.deepEqual(normalizzaAutomazioni(undefined), [])
})

test('il digest di oggi diventa la prima automazione', () => {
  const ultimo = { giorno: '2026-12-07', tentativi: 2, fatto: true, quando: il(7, 6, 45).getTime() }
  const accesa = automazioneDalDigest('06:15', ultimo, false)
  assert.deepEqual({ ora: accesa.ora, attiva: accesa.attiva, esito: accesa.esito }, { ora: '06:15', attiva: true, esito: ultimo })
  assert.deepEqual(normalizzaAutomazione(accesa), accesa)
  assert.equal(appuntamento(accesa, il(7, 8)), null)
  assert.equal(automazioneDalDigest('', ultimo, true).attiva, false)
  assert.equal(automazioneDalDigest('', undefined, true).ora, '07:30')

  // Same answers as the old digest, at every moment of the day.
  const male = { ...ultimo, fatto: false }
  for (const esito of [undefined, ultimo, male]) {
    for (let minuti = 0; minuti < 24 * 60; minuti += 5) {
      const adesso = il(7, 0, minuti)
      const nuova = appuntamento(automazioneDalDigest('06:15', esito, false), adesso)
      assert.equal(nuova !== null, daFare(orario(adesso, '06:15'), adesso, esito), adesso.toString())
    }
  }
})

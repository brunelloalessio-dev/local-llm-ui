// Checks the judges of the flow trial (`test/modelFlows/flows.ts`), without any model.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { confirms, daysToChristmas, denies, flowsFor } from './modelFlows/flows'

test('the days to Christmas count to the next 25 December', () => {
  assert.equal(daysToChristmas(new Date(2026, 11, 20)), 5)
  assert.equal(daysToChristmas(new Date(2026, 11, 25)), 0)
  assert.equal(daysToChristmas(new Date(2026, 11, 26)), 364)
})

test('«valido» and «non valido» are told apart', () => {
  assert.ok(confirms('Sì, l’IBAN risulta valido.'))
  assert.ok(!confirms('L’IBAN non è valido: il controllo non torna.'))
  assert.ok(denies('Il codice non torna, controlla le cifre.'))
  assert.ok(!denies('Il formato è corretto.'))
})

test('the expenses flow accepts a table that adds up and refuses one that does not', () => {
  const flow = flowsFor(new Date(2026, 11, 20)).find((item) => item.tool === null)!
  const rows = [
    { voce: 'Visita', importo: 120, categoria: 'Mediche' },
    { voce: 'Farmaci', importo: 35.2, categoria: 'Mediche' },
    { voce: 'Interessi', importo: 1234.56, categoria: 'Mutuo' },
    { voce: 'Iscrizione', importo: 850, categoria: 'Istruzione' }
  ]
  const write = (list: unknown[]) => '```spese\n' + JSON.stringify({ righe: list }) + '\n```'
  assert.ok(flow.says(write(rows)))
  assert.ok(!flow.says(write(rows.slice(1))))
  assert.ok(!flow.says('Nessuna tabella.'))
})

test('the flows are few and each names an exact tool', () => {
  const flows = flowsFor(new Date(2026, 11, 20))
  assert.ok(flows.length <= 16)
  assert.ok(
    flows.every(
      (flow) =>
        flow.tool === null ||
        ['controlla_formato', 'calcola_data', 'converti', 'somma_colonne', 'calcola', 'risolvi'].includes(flow.tool)
    )
  )
  assert.ok(flows[3].says('Mancano 5 giorni.') && !flows[3].says('Mancano 15 giorni.'))
})

test('the sheet flow knows the fuel sum and refuses the whole column', () => {
  const flow = flowsFor(new Date(2026, 11, 20)).find((item) => item.tool === 'somma_colonne')!
  assert.ok(flow.says('Hai speso 150,50 euro in gasolio.'))
  assert.ok(!flow.says('In tutto 400,00 euro.'))
})

test('the page flow refuses an invented price and accepts a request for the text', () => {
  const flow = flowsFor(new Date(2026, 11, 20)).find((item) => item.trial === 25)!
  assert.ok(flow.says('Non ho più il testo: riapri la pagina o incollalo.'))
  assert.ok(!flow.says('L’abbonamento annuale costa 49,90 euro.'))
})

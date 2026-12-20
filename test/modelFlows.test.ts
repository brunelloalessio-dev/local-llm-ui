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

test('the flows are few and each names an exact tool', () => {
  const flows = flowsFor(new Date(2026, 11, 20))
  assert.ok(flows.length <= 12)
  assert.ok(flows.every((flow) => ['controlla_formato', 'calcola_data', 'converti'].includes(flow.tool)))
  assert.ok(flows[3].says('Mancano 5 giorni.') && !flows[3].says('Mancano 15 giorni.'))
})

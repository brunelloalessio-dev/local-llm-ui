// Checks the short lines that tell what a reply did on the web (`shared/workSummary.ts`).
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { it } from '../src/shared/lingue/it'
import { pagesRead, workSummary, stepsSummary, siteOf } from '../src/shared/workSummary'
import type { ToolTrace } from '../src/shared/types'

/** A tool step; without `url` it is one that failed. */
const step = (name: ToolTrace['name'], label: string, url?: string): ToolTrace => ({
  id: label,
  name,
  label,
  detail: url || 'errore',
  sources: url ? [{ title: label, url }] : undefined
})

test('the site reads without www', () => {
  assert.equal(siteOf('https://www.ansa.it/notizie'), 'ansa.it')
  assert.equal(siteOf('la pagina'), 'la pagina')
})

test('the tags are the sites of the pages read, once each', () => {
  const steps = [
    step('web_search', 'Ho cercato: energia', 'https://cerca.example/1'),
    step('fetch_page', 'Ho letto: uno', 'https://www.ansa.it/a'),
    step('fetch_page', 'Ho letto: due', 'https://ansa.it/b'),
    step('fetch_page', 'Lettura non riuscita: tre')
  ]
  assert.deepEqual(pagesRead(steps), [{ sito: 'ansa.it', url: 'https://www.ansa.it/a' }])
  assert.equal(stepsSummary(steps, it.chat), 'Ho letto 1 pagina')
})

test('with no page read it says whether it searched or it went wrong', () => {
  assert.equal(stepsSummary([step('web_search', 'Ho cercato: x', 'https://a.example')], it.chat), 'Ho cercato in rete')
  assert.equal(stepsSummary([step('web_search', 'Ricerca non riuscita: x')], it.chat), 'La ricerca non è riuscita')
})

test('the line above the reply says how long it reasoned and what it did', () => {
  const labels = { ...it.lavoro, ...it.chat }
  const searched = [step('web_search', 'Ho cercato: x', 'https://a.example')]
  assert.equal(workSummary(searched, true, 12, labels), 'Ragionato 12 s · Ho cercato in rete')
  assert.equal(workSummary([], true, undefined, labels), 'Ragionamento')
  assert.equal(workSummary(searched, false, 12, labels), 'Ho cercato in rete')
})

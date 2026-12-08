// Checks the short lines that tell what a reply did on the web (`shared/siti.ts`).
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { it } from '../src/shared/lingue/it'
import { pagineLette, riassuntoLavoro, riassuntoPassi, sitoDi } from '../src/shared/siti'
import type { ToolTrace } from '../src/shared/types'

/** A tool step; without `url` it is one that failed. */
const passo = (name: ToolTrace['name'], label: string, url?: string): ToolTrace => ({
  id: label,
  name,
  label,
  detail: url || 'errore',
  sources: url ? [{ title: label, url }] : undefined
})

test('il sito si legge senza www', () => {
  assert.equal(sitoDi('https://www.ansa.it/notizie'), 'ansa.it')
  assert.equal(sitoDi('la pagina'), 'la pagina')
})

test('le targhette sono i siti delle pagine lette, una volta sola', () => {
  const passi = [
    passo('web_search', 'Ho cercato: energia', 'https://cerca.example/1'),
    passo('fetch_page', 'Ho letto: uno', 'https://www.ansa.it/a'),
    passo('fetch_page', 'Ho letto: due', 'https://ansa.it/b'),
    passo('fetch_page', 'Lettura non riuscita: tre')
  ]
  assert.deepEqual(pagineLette(passi), [{ sito: 'ansa.it', url: 'https://www.ansa.it/a' }])
  assert.equal(riassuntoPassi(passi), 'Ho letto 1 pagina')
})

test('senza pagine lette dice se ha cercato o se è andata male', () => {
  assert.equal(riassuntoPassi([passo('web_search', 'Ho cercato: x', 'https://a.example')]), 'Ho cercato in rete')
  assert.equal(riassuntoPassi([passo('web_search', 'Ricerca non riuscita: x')]), 'La ricerca non è riuscita')
})

test('la riga sopra la risposta dice quanto ha ragionato e cosa ha fatto', () => {
  const testi = it.lavoro
  const cercato = [passo('web_search', 'Ho cercato: x', 'https://a.example')]
  assert.equal(riassuntoLavoro(cercato, true, 12, testi), 'Ragionato 12 s · Ho cercato in rete')
  assert.equal(riassuntoLavoro([], true, undefined, testi), 'Ragionamento')
  assert.equal(riassuntoLavoro(cercato, false, 12, testi), 'Ho cercato in rete')
})

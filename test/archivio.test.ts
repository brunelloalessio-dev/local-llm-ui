import assert from 'node:assert/strict'
import { test } from 'node:test'
import { compattaPagine, conservaChat } from '../src/shared/archivio'
import { leggiCoda } from '../src/shared/coda'
import { leggiCopia } from '../src/shared/copia'
import { normalizzaQuaderni } from '../src/shared/quaderni'
import type { Conversation, OllamaMessage } from '../src/shared/types'

const GIORNO = 86_400_000

function chat(id: string, extra: Partial<Conversation> = {}): Conversation {
  return {
    id,
    title: id,
    mode: 'chat',
    model: 'm',
    webSearch: true,
    createdAt: 0,
    updatedAt: Date.now(),
    messages: [{ id: `${id}-1`, role: 'user', content: 'ciao' }],
    transcript: [],
    ...extra
  }
}

test('la scadenza toglie le chat vecchie e vuote, non quelle fissate', () => {
  const vecchia = chat('vecchia', { updatedAt: Date.now() - 40 * GIORNO })
  const fissata = chat('fissata', { updatedAt: Date.now() - 40 * GIORNO, fissata: true })
  const vuota = chat('vuota', { messages: [] })
  const nuova = chat('nuova')
  const esito = conservaChat([vecchia, fissata, vuota, nuova], 'vecchia', 30)
  assert.deepEqual(esito.conversations.map((c) => c.id), ['fissata', 'nuova'])
  assert.equal(esito.activeId, 'fissata')
})

test('con zero giorni si tengono tutte', () => {
  const vecchia = chat('vecchia', { updatedAt: 1 })
  assert.equal(conservaChat([vecchia], 'vecchia', 0).conversations.length, 1)
})

test('il testo lungo di una pagina letta esce dal contesto', () => {
  const transcript: OllamaMessage[] = [
    { role: 'tool', content: JSON.stringify({ title: 'Titolo', content: 'x'.repeat(2000) }) }
  ]
  assert.equal(compattaPagine(transcript), true)
  assert.match(transcript[0].content, /Pagina già letta: Titolo/)
  assert.equal(compattaPagine(transcript), false)
})

test('la coda tiene al massimo tre seguiti e due fatti', () => {
  const coda = leggiCoda('prima {"memoria":["a","b","c"],"seguiti":["1","2","3","4"]} dopo')
  assert.equal(coda.memoria.length, 2)
  assert.equal(coda.seguiti.length, 3)
  assert.deepEqual(leggiCoda('niente'), { memoria: [], seguiti: [] })
  assert.equal(leggiCoda('{"titolo":"«Pane in casa»."}').titolo, 'Pane in casa')
  assert.equal(leggiCoda('{"titolo":"Il film «Dune»"}').titolo, 'Il film «Dune»')
  assert.equal(leggiCoda('{"titolo":"  "}').titolo, undefined)
})

test('una copia che non è di Lume viene rifiutata', () => {
  assert.equal(leggiCopia(null).ok, false)
  assert.equal(leggiCopia({ lume: 2, conversations: [] }).ok, false)
})

test('una copia buona scarta i messaggi malformati', () => {
  const esito = leggiCopia({
    lume: 1,
    conversations: [{ id: 'a', messages: [{ id: '1', role: 'user', content: 'x' }, { role: 'sistema' }], transcript: [] }]
  })
  assert.ok(esito.ok)
  assert.equal(esito.file.conversations[0].messages.length, 1)
})

test('restano al massimo venti tra base e progetti, e ne esiste sempre uno', () => {
  const tanti = Array.from({ length: 25 }, (_, n) => ({ id: `q${n}`, nome: `Q${n}`, nota: '' }))
  assert.equal(normalizzaQuaderni({ quaderni: tanti }).quaderni.length, 20)
  assert.equal(normalizzaQuaderni({}).quaderni[0].id, 'personale')
})

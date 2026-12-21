// What ⌘K finds besides chats and commands (`components/palette/paletteThings.ts`).
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { findThings, type ThingOpeners, type ThingSources } from '../src/renderer/src/components/palette/paletteThings'
import { TESTI } from '../src/shared/lingue/index'

const sources: ThingSources = {
  lists: [
    {
      id: 'l1',
      name: 'Spesa',
      items: [
        { id: 'i1', text: 'Caffè macinato', done: false, addedAt: 1 },
        { id: 'i2', text: 'Latte', done: true, addedAt: 1 }
      ]
    }
  ],
  projects: [{ id: 'p1', nome: 'Casa nuova', nota: '' }],
  documents: { p1: [{ id: 'd1', name: 'Polizza incendio.pdf', chars: 10, addedAt: 1 }], gone: [] },
  meetings: [
    {
      chatId: 'c1',
      messageId: 'm1',
      index: 0,
      at: '2026-12-16 15:04',
      chat: 'Tetto',
      text: 'Il preventivo delle tegole è arrivato'
    }
  ],
  prompts: [
    { id: 's1', nome: 'Reclamo', testo: 'Scrivi un reclamo cortese al gestore della luce' },
    { id: 's2', nome: 'Latte e biscotti', testo: 'altro', procedure: true }
  ],
  kept: [{ id: 'k1', kind: 'sheet', name: 'Spese di casa', at: 1, chat: 'Bilancio' }]
} as unknown as ThingSources

/** Where a line leads, written down. */
const opened: string[] = []
const go: ThingOpeners = {
  list: (name) => opened.push(`list ${name}`),
  documents: (id) => opened.push(`documents ${id}`),
  chat: (id, words) => opened.push(`chat ${id} ${words}`),
  prompt: (prompt) => opened.push(`prompt ${prompt.id}`),
  kept: (id) => opened.push(`kept ${id}`)
}
const find = (query: string) => findThings(sources, query, { go, words: TESTI.it })

test('each kind is found by its own words, accents and capitals aside, and opens where it is', () => {
  for (const [query, label, where] of [
    ['caffe', 'Caffè macinato', 'list Spesa'],
    ['polizza', 'Polizza incendio.pdf', 'documents p1'],
    ['tegole', 'Tetto', 'chat c1 tegole'],
    ['gestore luce', 'Reclamo', 'prompt s1'],
    ['bilancio', 'Spese di casa', 'kept k1']
  ]) {
    const lines = find(query)
    assert.deepEqual(
      lines.map((line) => line.label),
      [label],
      query
    )
    lines[0].run()
    assert.equal(opened.at(-1), where)
  }
})

test('a list is found by its name too, and what the commands already show is not repeated', () => {
  assert.deepEqual(
    find('spes').map((line) => line.label),
    ['Spesa', 'Spese di casa']
  )
  // The prompt «Latte e biscotti» is among the commands by its name; ticked things do not come up.
  assert.deepEqual(find('latte'), [])
  assert.deepEqual(find('   '), [])
  // The commands do not look past accents: what they miss is found here.
  const accents = { ...sources, prompts: [{ id: 's3', nome: 'Perché no', testo: 'x' }] } as unknown as ThingSources
  assert.equal(findThings(accents, 'perche', { go, words: TESTI.it }).length, 1)
  assert.equal(findThings(accents, 'perché', { go, words: TESTI.it }).length, 0)
})

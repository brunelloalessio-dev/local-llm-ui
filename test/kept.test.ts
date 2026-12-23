// The collection of sheets, tables and charts kept by hand (`shared/kept.ts`, `main/kept.ts`).
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { keepThing, keptEntries, keptThing, renameKept, saveKeptSheet, takeAwayKept } from '../src/main/kept'
import { exportArchive, importArchive } from '../src/main/storage/archive'
import { data } from '../src/main/storage/state'
import { KEPT_MAX } from '../src/shared/limits'
import { asBackup } from '../src/shared/backup'
import { readKept } from '../src/shared/kept'
import { saveConversation } from '../src/main/store'
import type { Conversation } from '../src/shared/types'

const GRID = [
  ['Voce', 'Euro'],
  ['Luce', '40'],
  ['', '=SOMMA(B2:B2)']
]
const CHART = '{"tipo":"barre","titolo":"Bollette","dati":[{"nome":"Gen","valore":40},{"nome":"Feb","valore":35}]}'
const chat = (id: string, more: Partial<Conversation> = {}) =>
  saveConversation({ id, title: 'Luce e gas', updatedAt: 1, messages: [], transcript: [], ...more } as Conversation)

test('a sheet is kept with its formulas, changed, renamed and taken away', () => {
  chat('c1')
  const kept = keepThing({ kind: 'sheet', name: 'Casa', grid: GRID, chatId: 'c1' })
  assert.ok('id' in kept)
  assert.deepEqual(keptThing(kept.id)?.grid, GRID)
  const [entry] = keptEntries()
  assert.deepEqual([entry.name, entry.kind, entry.chat], ['Casa', 'sheet', 'Luce e gas'])
  // The list says what there is, not what is written inside.
  assert.equal('grid' in entry, false)
  assert.equal(saveKeptSheet(kept.id, [['Nuovo']]), true)
  assert.deepEqual(keptThing(kept.id)?.grid, [['Nuovo']])
  renameKept(kept.id, '  Spese di casa ')
  assert.equal(keptEntries()[0].name, 'Spese di casa')
  renameKept(kept.id, '   ')
  assert.equal(keptEntries()[0].name, 'Spese di casa')
  takeAwayKept(kept.id)
  assert.deepEqual(keptEntries(), [])
  assert.equal(saveKeptSheet(kept.id, GRID), false)
})

test('without a name it takes the title of its chat, and a temporary chat leaves no trace', () => {
  chat('c2')
  const table = keepThing({ kind: 'table', name: '', grid: GRID, chatId: 'c2' })
  assert.ok('id' in table)
  assert.equal(keptThing(table.id)?.name, 'Luce e gas')
  chat('c3', { temporary: true, title: 'Segreto' })
  const chart = keepThing({ kind: 'chart', name: '', chart: CHART, chatId: 'c3' })
  assert.ok('id' in chart)
  assert.ok(!JSON.stringify(keptThing(chart.id)).includes('Segreto'))
  // The field, not the text: the random id of the thing may well contain «c3».
  assert.equal(keptThing(chart.id)?.chatId, undefined)
  for (const { id } of keptEntries()) takeAwayKept(id)
})

test('the same table of the same chat is kept once, another chat or another content is new', () => {
  chat('c4')
  chat('c5')
  const table = { kind: 'table', name: 'Bollette', grid: GRID }
  const first = keepThing({ ...table, chatId: 'c4' })
  assert.deepEqual(keepThing({ ...table, name: 'Altro nome', chatId: 'c4' }), first)
  assert.equal(keptEntries().length, 1)
  keepThing({ ...table, chatId: 'c5' })
  keepThing({ ...table, kind: 'sheet', chatId: 'c4' })
  keepThing({ ...table, grid: [['Nuovo']], chatId: 'c4' })
  assert.equal(keptEntries().length, 4)
  for (const { id } of keptEntries()) takeAwayKept(id)
})

test('what comes from outside is checked, and the collection has an end', () => {
  for (const wrong of [
    {},
    { kind: 'sheet', name: 'x' },
    { kind: 'sheet', name: 'x', grid: [] },
    { kind: 'sheet', name: 'x', grid: [[1, 2]] },
    { kind: 'chart', name: 'x', chart: 'non è un grafico' },
    { kind: 'foto', name: 'x', grid: GRID }
  ])
    assert.deepEqual(keepThing(wrong), { error: 'wrong' }, JSON.stringify(wrong))
  const huge = Array.from({ length: 500 }, () => Array.from({ length: 40 }, () => 'x'.repeat(900)))
  assert.deepEqual(keepThing({ kind: 'sheet', name: 'x', grid: huge }), { error: 'big' })
  for (let count = 0; count < KEPT_MAX; count += 1) keepThing({ kind: 'table', name: `${count}`, grid: GRID })
  assert.deepEqual(keepThing({ kind: 'table', name: 'uno di troppo', grid: GRID }), { error: 'full' })
  // The last kept comes first.
  assert.equal(keptEntries()[0].name, String(KEPT_MAX - 1))
  data.kept = []
})

test('it goes into the copies and comes back; an older copy leaves it alone', () => {
  keepThing({ kind: 'chart', name: 'Bollette', chart: CHART })
  const copy = JSON.stringify(exportArchive())
  data.kept = []
  assert.equal(importArchive(JSON.parse(copy)).ok, true)
  assert.equal(keptEntries()[0].name, 'Bollette')
  const old = JSON.parse(copy)
  delete old.kept
  assert.equal(importArchive(old).ok, true)
  assert.equal(keptEntries().length, 1)
  assert.deepEqual(readKept([{ id: 'a', kind: 'sheet', name: 'senza celle', at: 1 }, null, 3]), [])
})

test('a daily copy of the data brings back the collection and the lists it had', () => {
  data.kept = []
  keepThing({ kind: 'table', name: 'Tornata', grid: GRID })
  const lists = [{ id: 'l1', name: 'Spesa', items: [{ id: 'i1', text: 'latte', done: false, addedAt: 1 }] }]
  const stored = JSON.parse(JSON.stringify({ settings: data.settings, conversations: [], kept: data.kept, lists }))
  data.kept = []
  data.lists = []
  assert.equal(importArchive(asBackup(stored)).ok, true)
  assert.equal(keptEntries()[0].name, 'Tornata')
  assert.equal(data.lists[0].name, 'Spesa')
})

test('the cells still to check are kept with their sheet, and go when they are settled', () => {
  const kept = keepThing({ kind: 'sheet', name: 'Turni', grid: GRID, doubts: [[1, 0], [99, 0], 'x'] })
  assert.ok('id' in kept)
  assert.deepEqual(keptThing(kept.id)?.doubts, [[1, 0]])
  assert.equal(saveKeptSheet(kept.id, GRID, []), true)
  assert.equal(keptThing(kept.id)?.doubts, undefined)
  takeAwayKept(kept.id)
})

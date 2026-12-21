import assert from 'node:assert/strict'
import { test } from 'node:test'
import { addListItem, addListItems, getLists } from '../src/main/tickLists'
import { TICK_LISTS_MAX } from '../src/shared/limits'
import {
  addToList,
  clearTicked,
  listFromArgs,
  listProposalFrom,
  readTickLists,
  tickItem,
  untickAll
} from '../src/shared/tickList'

/** Ids in order, so the tests can name them. */
const ids = () => {
  let at = 0
  return () => `id${++at}`
}

test('a proposal needs a list name and some things, each once', () => {
  assert.deepEqual(listFromArgs({ lista: 'Spesa', cose: ['latte', 'Latte', ' pane '] }), {
    list: 'Spesa',
    items: ['latte', 'pane'],
    state: 'proposed'
  })
  assert.ok('error' in listFromArgs({ cose: ['latte'] }))
  assert.ok('error' in listFromArgs({ lista: 'Spesa', cose: [] }))
  assert.equal(listProposalFrom({ list: 'Spesa', items: ['latte'], state: 'added' })?.state, 'added')
  assert.equal(listProposalFrom({ list: 'Spesa', items: [] }), undefined)
})

test('adding makes the list once, keeps things once and brings back a ticked one', () => {
  const newId = ids()
  let lists = addToList([], 'Spesa', ['latte', 'pane'], newId) ?? []
  assert.equal(lists.length, 1)
  lists = tickItem(lists, lists[0].id, lists[0].items[0].id, true)
  lists = addToList(lists, 'spesa', ['Latte', 'uova'], newId) ?? []
  assert.equal(lists.length, 1)
  assert.deepEqual(
    lists[0].items.map((item) => [item.text, item.done]),
    [
      ['latte', false],
      ['pane', false],
      ['uova', false]
    ]
  )
})

test('ticked things are cleared, and a list left empty goes', () => {
  const newId = ids()
  let lists = addToList([], 'Cose da fare', ['bollette'], newId) ?? []
  lists = addToList(lists, 'Spesa', ['latte', 'pane'], newId) ?? []
  const spesa = lists[1]
  lists = clearTicked(tickItem(lists, spesa.id, spesa.items[0].id, true), spesa.id)
  assert.deepEqual(
    lists[1].items.map((item) => item.text),
    ['pane']
  )
  const todo = lists[0]
  lists = clearTicked(tickItem(lists, todo.id, todo.items[0].id, true), todo.id)
  assert.deepEqual(
    lists.map((list) => list.name),
    ['Spesa']
  )
})

test('no new list beyond the limit, and stored lists are checked', () => {
  const full = Array.from({ length: TICK_LISTS_MAX }, (_, index) => ({ id: `l${index}`, name: `L${index}`, items: [] }))
  assert.equal(addToList(full, 'Nuova', ['x'], ids()), null)
  assert.deepEqual(
    readTickLists([{ id: 'a', name: 'Spesa', items: [{ id: 'i', text: 'latte', done: true }, { text: '' }] }, 'x']),
    [{ id: 'a', name: 'Spesa', items: [{ id: 'i', text: 'latte', done: true, addedAt: 0 }] }]
  )
})

test('the ingredients of a recipe go in together, more than a card proposes', () => {
  const many = Array.from({ length: 25 }, (_, index) => `ingrediente ${index}`)
  assert.equal(addListItems('Spesa per la torta', [...many, '', 7]), true)
  assert.equal(getLists().find((list) => list.name === 'Spesa per la torta')?.items.length, 25)
  // For more people: the amounts of before go, what was ticked or written by hand stays.
  addListItems('Cena', ['riso, 320 g', 'zucca, 500 g'])
  addListItem('Cena', 'vino')
  addListItems('Cena', ['riso, 480 g', 'zucca, 750 g'], ['riso, 320 g', 'zucca, 500 g'])
  assert.deepEqual(
    getLists()
      .find((list) => list.name === 'Cena')
      ?.items.map((item) => item.text),
    ['vino', 'riso, 480 g', 'zucca, 750 g']
  )
  assert.equal(addListItems('Spesa', 'latte'), false)
  assert.equal(addListItems('', ['latte']), false)
})

test('a list used again goes back to do, and the others stay as they are', () => {
  const newId = ids()
  let lists = addToList([], 'Valigia', ['calze', 'caricatore'], newId) ?? []
  lists = addToList(lists, 'Spesa', ['latte'], newId) ?? []
  for (const list of lists) for (const item of list.items) lists = tickItem(lists, list.id, item.id, true)
  lists = untickAll(lists, lists[0].id)
  assert.deepEqual(
    lists.map((list) => list.items.map((item) => item.done)),
    [[false, false], [true]]
  )
})

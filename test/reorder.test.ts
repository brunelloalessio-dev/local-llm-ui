// Checks the order put by hand on lists, projects and pinned chats: how it is applied and what a request can do.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { orderFrom, reordered } from '../src/shared/reorder'
import { compareChats } from '../src/shared/retention'
import { listParts } from '../src/renderer/src/components/sidebar/chatList'
import { parseChatSearch } from '../src/shared/chatSearch'
import { projectsOf } from '../src/shared/notebooks'
import type { Conversation } from '../src/shared/types'
import { putInOrder } from '../src/main/reorder'
import { addListItem, getLists, tickListItem } from '../src/main/tickLists'
import {
  createConversation,
  getConversation,
  getSettings,
  loadStore,
  pinConversation,
  updateSettings
} from '../src/main/store'

const things = ['a', 'b', 'c', 'd'].map((id) => ({ id }))
const ids = (items: { id: string }[]) => items.map((item) => item.id).join('')

test('the named things swap among their own places, the others do not move', () => {
  assert.equal(ids(reordered(things, ['d', 'c', 'b', 'a'])), 'dcba')
  assert.equal(ids(reordered(things, ['d', 'b'])), 'adcb')
})

test('unknown and repeated names change nothing and lose nothing', () => {
  assert.equal(ids(reordered(things, ['x', 'c', 'c', 'a'])), 'cbad')
  assert.equal(ids(reordered(things, [])), 'abcd')
})

test('the order of a request is read with care', () => {
  assert.deepEqual(orderFrom('a,b,,c'), ['a', 'b', 'c'])
  assert.deepEqual(orderFrom(['a']), [])
  assert.deepEqual(orderFrom(undefined), [])
})

test('the things of a list and the lists themselves keep the order given', () => {
  loadStore()
  for (const thing of ['Latte', 'Pane', 'Uova']) addListItem('Spesa', thing)
  addListItem('Casa', 'Lampadina')
  const list = () => getLists().find((item) => item.name === 'Spesa')!
  const [milk, bread, eggs] = list().items
  tickListItem(list().id, bread.id, true)
  // The ticked one is not on the part that moves: it keeps its place.
  putInOrder('items', [eggs.id, milk.id].join(','), list().id)
  assert.deepEqual(
    list().items.map((item) => item.text),
    ['Uova', 'Pane', 'Latte']
  )
  putInOrder(
    'lists',
    getLists()
      .map((item) => item.id)
      .reverse()
      .join(',')
  )
  assert.equal(getLists()[0].name, 'Casa')
  putInOrder('nonsense', 'x')
  assert.equal(getLists().length, 2)
})

test('projects change place, and the base one stays the base', () => {
  loadStore()
  updateSettings({
    quaderni: [
      { id: 'personale', nome: 'Personale', nota: '' },
      { id: 'uno', nome: 'Uno', nota: 'n1' },
      { id: 'due', nome: 'Due', nota: '' }
    ]
  })
  putInOrder('projects', 'due,uno')
  assert.deepEqual(
    projectsOf(getSettings().quaderni).map((project) => project.id),
    ['due', 'uno']
  )
  assert.equal(getSettings().quaderni.find((project) => project.id === 'uno')?.nota, 'n1')
  // The base project cannot be moved into the folders.
  putInOrder('projects', 'uno,personale,due')
  assert.equal(projectsOf(getSettings().quaderni).length, 2)
})

test('pinned chats keep the order given, whichever is written last', () => {
  loadStore()
  const [first, second] = [createConversation(), createConversation()]
  pinConversation(first.id, true)
  pinConversation(second.id, true)
  putInOrder('pinned', `${first.id},${second.id}`)
  getConversation(second.id)!.updatedAt = Date.now() + 5000
  const pinned = () =>
    listParts([getConversation(second.id)!, getConversation(first.id)!], [], parseChatSearch('')).top[0].items
  assert.deepEqual(
    pinned().map((chat) => chat.id),
    [first.id, second.id]
  )
  // Taken off and pinned again it starts afresh, with the newest first.
  pinConversation(first.id, false)
  assert.equal(getConversation(first.id)?.pinOrder, undefined)
  pinConversation(first.id, true)
  assert.equal(pinned()[0].id, second.id)
  // A chat that is not pinned gets no order.
  const loose = createConversation()
  putInOrder('pinned', loose.id)
  assert.equal(getConversation(loose.id)?.pinOrder, undefined)
})

test('without an order the newest pinned chat goes first', () => {
  const chat = (id: string, updatedAt: number, more: Partial<Conversation> = {}) =>
    ({ id, updatedAt, fissata: true, ...more }) as Conversation
  assert.equal(ids([chat('a', 1), chat('b', 2)].sort(compareChats)), 'ba')
  assert.equal(ids([chat('a', 9, { pinOrder: 1 }), chat('b', 2, { pinOrder: 0 })].sort(compareChats)), 'ba')
})

// Checks which lines the ⌘K palette shows (`components/palette/paletteItems.ts`).
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { paletteItems, type PaletteItem } from '../src/renderer/src/components/palette/paletteItems'
import type { Conversation } from '../src/shared/types'

/** A minimal chat for the tests. */
function chat(id: string, title: string, text = ''): Conversation {
  return {
    id,
    title,
    mode: 'chat',
    model: 'm',
    webSearch: false,
    createdAt: 1,
    updatedAt: 1,
    messages: text ? [{ id: `${id}-m`, role: 'assistant', content: text }] : [],
    transcript: []
  } as unknown as Conversation
}

const commands: PaletteItem[] = [
  { id: 'new', kind: 'command', label: 'Nuova chat', run: () => {} },
  { id: 'settings', kind: 'command', label: 'Impostazioni', run: () => {} }
]

test('with nothing typed it shows the chats and every command', () => {
  const lines = paletteItems([chat('a', 'Uno'), chat('b', 'Due')], commands, '  ', () => {}, 'Senza titolo')
  assert.deepEqual(
    lines.map((line) => line.id),
    ['chat-a', 'chat-b', 'new', 'settings']
  )
})

test('it shows at most 8 chats, and an empty title gets the fallback name', () => {
  const many = Array.from({ length: 12 }, (_, i) => chat(`c${i}`, i === 0 ? '' : `Chat ${i}`))
  const lines = paletteItems(many, [], '', () => {}, 'Senza titolo')
  assert.equal(lines.length, 8)
  assert.equal(lines[0].label, 'Senza titolo')
})

test('a chat found by its text shows the excerpt and opens on those words', () => {
  const opened: Array<[string, string | undefined]> = []
  const lines = paletteItems(
    [chat('a', 'Casa', 'Domani chiamo l’Idraulico')],
    [],
    'idraulico',
    (id, search) => opened.push([id, search]),
    'x'
  )
  assert.equal(lines.length, 1)
  assert.ok(lines[0].hint?.toLocaleLowerCase('it').includes('idraulico'))
  lines[0].run()
  assert.deepEqual(opened, [['a', 'idraulico']])
})

test('a chat found by its title opens without a search, and commands are filtered', () => {
  const opened: Array<[string, string | undefined]> = []
  const lines = paletteItems(
    [chat('a', 'Idraulico')],
    commands,
    'impost',
    (id, search) => opened.push([id, search]),
    'x'
  )
  assert.deepEqual(
    lines.map((line) => line.id),
    ['settings']
  )
  const byTitle = paletteItems(
    [chat('a', 'Idraulico')],
    commands,
    'idra',
    (id, search) => opened.push([id, search]),
    'x'
  )
  byTitle[0].run()
  assert.deepEqual(opened, [['a', undefined]])
})

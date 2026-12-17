import assert from 'node:assert/strict'
import { test } from 'node:test'
import { importSourceOf, readChatGpt, readClaude, readExport } from '../src/shared/chatImport'

const node = (id: string, parent: string | null, role: string, text: string, time: number, extra = {}) => ({
  id,
  parent,
  message: { author: { role }, create_time: time, content: { content_type: 'text', parts: [text] }, ...extra }
})

const gpt = [
  {
    title: 'Viaggio a Roma',
    conversation_id: 'abc',
    create_time: 1_700_000_000,
    update_time: 1_700_000_500,
    current_node: 'a2b',
    mapping: {
      root: { id: 'root', parent: null, message: null },
      sys: node('sys', 'root', 'system', 'Be nice', 1),
      u1: node('u1', 'sys', 'user', 'Cosa vedere a Roma?', 1_700_000_001),
      a2: node('a2', 'u1', 'assistant', 'prima risposta (rigenerata)', 1_700_000_002),
      a2b: node('a2b', 'u1', 'assistant', 'Il Colosseo.', 1_700_000_003),
      hid: node('hid', 'a2b', 'assistant', 'nascosto', 1_700_000_004, {
        metadata: { is_visually_hidden_from_conversation: true }
      })
    }
  }
]

test('reads a ChatGPT chat along the branch that was kept', () => {
  const chats = readChatGpt(gpt)
  assert.equal(chats.length, 1)
  assert.equal(chats[0].title, 'Viaggio a Roma')
  assert.equal(chats[0].sourceId, 'abc')
  assert.equal(chats[0].createdAt, 1_700_000_000_000)
  assert.deepEqual(
    chats[0].messages.map((message) => [message.role, message.content]),
    [
      ['user', 'Cosa vedere a Roma?'],
      ['assistant', 'Il Colosseo.']
    ]
  )
})

test('reads a Claude chat, from the content blocks or the plain text', () => {
  const claude = [
    {
      uuid: 'u-1',
      name: '',
      created_at: '2025-03-01T10:00:00Z',
      updated_at: '2025-03-01T10:05:00Z',
      chat_messages: [
        { sender: 'human', text: 'Ciao', created_at: '2025-03-01T10:00:00Z' },
        { sender: 'assistant', text: 'old', content: [{ type: 'text', text: 'Salve!' }, { type: 'tool_use' }] },
        { sender: 'human', text: '   ' }
      ]
    },
    { uuid: 'u-2', chat_messages: [] }
  ]
  const chats = readClaude(claude)
  assert.equal(chats.length, 1)
  assert.equal(chats[0].title, 'Ciao')
  assert.deepEqual(
    chats[0].messages.map((message) => message.content),
    ['Ciao', 'Salve!']
  )
  assert.equal(chats[0].createdAt, Date.parse('2025-03-01T10:00:00Z'))
})

test('tells the two sources apart and ignores anything else', () => {
  assert.equal(importSourceOf(gpt), 'chatgpt')
  assert.equal(importSourceOf([{ chat_messages: [] }]), 'claude')
  assert.equal(importSourceOf([{ other: 1 }]), null)
  assert.equal(importSourceOf('x'), null)
  assert.equal(readExport([{ a: 1 }]), null)
  assert.equal(readExport([gpt, gpt])?.chats.length, 2)
})

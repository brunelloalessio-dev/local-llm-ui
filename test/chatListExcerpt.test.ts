import assert from 'node:assert/strict'
import { test } from 'node:test'
import { excerpt } from '../src/renderer/src/components/sidebar/chatList'
import type { Conversation } from '../src/shared/types'

test('the search finds words inside an attached document', () => {
  const chat = {
    messages: [
      {
        id: '1',
        role: 'user',
        content: 'Leggi questo',
        documenti: [{ nome: 'a.pdf', testo: 'Il canone è di 700 euro al mese' }]
      }
    ]
  } as unknown as Conversation
  assert.match(excerpt(chat, 'canone'), /canone è di 700 euro/)
  assert.equal(excerpt(chat, 'assente'), '')
})

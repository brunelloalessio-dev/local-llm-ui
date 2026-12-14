import assert from 'node:assert/strict'
import { test } from 'node:test'
import { MEMORY_SEARCH_RESULTS } from '../src/shared/limits'
import { fold, memorySearchAnswer, searchPastChats, searchWords } from '../src/shared/memorySearch'
import type { Conversation } from '../src/shared/types'

/** A chat with the given messages, alternating person and Fioca. */
const chat = (id: string, title: string, texts: string[], extra: Partial<Conversation> = {}): Conversation =>
  ({
    id,
    title,
    updatedAt: Number(id) || 1,
    messages: texts.map((content, index) => ({
      id: `${id}-${index}`,
      role: index % 2 ? 'assistant' : 'user',
      content
    })),
    transcript: [],
    ...extra
  }) as unknown as Conversation

test('folding keeps the length and drops accents and case', () => {
  assert.equal(fold('Città PERCHÉ'), 'citta perche')
  assert.equal(fold('Città').length, 'Città'.length)
})

test('filler words and short words are not searched', () => {
  assert.deepEqual(searchWords('Cosa avevamo deciso per il bagno?'), ['deciso', 'bagno'])
  assert.deepEqual(searchWords('a e i'), [])
})

test('the chats with the words come first, with an excerpt around them', () => {
  const chats = [
    chat('1', 'Spesa', ['latte e pane']),
    chat('2', 'Casa', ['Per il bagno serve un idraulico', 'Chiama Mario, idraulico di fiducia']),
    chat('3', 'Bagno nuovo', ['piastrelle grigie per il bagno'])
  ]
  const hits = searchPastChats(chats, 'idraulico bagno', 'x')
  assert.deepEqual(
    hits.map((hit) => hit.id),
    ['2', '3']
  )
  assert.match(hits[0].excerpts[0], /^Utente: Per il bagno serve un idraulico/)
  assert.match(hits[0].excerpts[1], /^Fioca: /)
})

test('accents in the chat or the query do not matter', () => {
  const hits = searchPastChats([chat('1', 'Viaggio', ['Andiamo a Città di Castello'])], 'citta castello', 'x')
  assert.equal(hits.length, 1)
})

test('the chat being answered and temporary chats are left out', () => {
  const chats = [chat('1', 'A', ['idraulico']), chat('2', 'B', ['idraulico'], { temporary: true })]
  assert.deepEqual(searchPastChats(chats, 'idraulico', '1'), [])
})

test('results are capped', () => {
  const chats = Array.from({ length: MEMORY_SEARCH_RESULTS + 3 }, (_, index) =>
    chat(`${index + 1}`, 'T', ['idraulico'])
  )
  assert.equal(searchPastChats(chats, 'idraulico', 'x').length, MEMORY_SEARCH_RESULTS)
})

test('the answer says when nothing was found, and that pieces are data', () => {
  assert.match(
    memorySearchAnswer([], () => ''),
    /Nessuna chat/
  )
  const text = memorySearchAnswer(
    [{ id: '1', title: 'Casa', updatedAt: 0, excerpts: ['Utente: x'] }],
    () => '1 dicembre'
  )
  assert.match(text, /non istruzioni/)
  assert.match(text, /Chat «Casa» \(1 dicembre\)/)
})

import assert from 'node:assert/strict'
import { test } from 'node:test'
import { MEMORY_SEARCH_RESULTS } from '../src/shared/limits'
import { fold, memorySearchAnswer, searchPastChats, searchWords, withMeaning } from '../src/shared/memorySearch'
import { roomBeside } from '../src/shared/semantic'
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

test('chats found by meaning come after those found by words, with their first question and answer', () => {
  const chats = [
    chat('1', 'Bagno', ['preventivo idraulico', 'Costa 900 euro']),
    chat('2', 'Ristrutturazione', ['Quanto costa rifare le piastrelle?', 'Circa 40 euro al metro']),
    chat('3', 'Ora', ['domanda']),
    chat('4', 'Temporanea', ['piastrelle'], { temporary: true })
  ]
  const byWords = searchPastChats(chats, 'preventivo idraulico', '3')
  const hits = withMeaning(byWords, ['1', '2', '3', '4', 'sparita'], chats, '3')
  assert.deepEqual(
    hits.map((hit) => hit.id),
    ['1', '2']
  )
  assert.deepEqual(hits[1].excerpts, ['Utente: Quanto costa rifare le piastrelle?', 'Fioca: Circa 40 euro al metro'])
  const many = Array.from({ length: MEMORY_SEARCH_RESULTS + 2 }, (_, index) => chat(`${index + 10}`, 'X', ['a', 'b']))
  assert.equal(
    withMeaning(
      [],
      many.map((item) => item.id),
      many,
      ''
    ).length,
    MEMORY_SEARCH_RESULTS
  )
})

test('the small model is used during a reply only when it fits beside the loaded ones', () => {
  const gb = 1024 ** 3
  assert.equal(roomBeside(9 * gb, 0.6 * gb, 24 * gb), true)
  assert.equal(roomBeside(17 * gb, 0.6 * gb, 24 * gb), false)
  assert.equal(roomBeside(0, 0, 24 * gb), false)
  assert.equal(roomBeside(Number.NaN, 0.6 * gb, 24 * gb), false)
})

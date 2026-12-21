import assert from 'node:assert/strict'
import { test } from 'node:test'
import { MEMORY_SEARCH_RESULTS } from '../src/shared/limits'
import {
  earlierPieces,
  fold,
  holdsOutsideReading,
  memorySearchAnswer,
  searchPastChats,
  searchWords,
  withMeaning
} from '../src/shared/memorySearch'
import { runMemorySearchCall } from '../src/main/reply/memorySearchCall'
import { saveConversation } from '../src/main/store'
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

test('after a summary the older messages of the same chat are found, not those the model still has', () => {
  const long = chat('9', 'Viaggio', [
    'Il codice della cassetta è 4471',
    'Segnato: cassetta 4471.',
    'E il treno?',
    'La cassetta non c’entra: il treno è alle 9.'
  ])
  // The model holds the summary and the last exchange, word for word.
  long.transcript = [
    { role: 'user', content: 'Riassunto della chat fin qui. Usalo…' },
    { role: 'assistant', content: 'Continuo da questo riassunto.' },
    { role: 'user', content: 'E il treno?' },
    { role: 'assistant', content: 'La cassetta non c’entra: il treno è alle 9.' }
  ]
  const pieces = earlierPieces(long, 'codice cassetta')
  assert.equal(pieces.length, 2)
  assert.match(pieces[0], /^Utente: .*4471/)
  // Without a summary the model has every message already.
  assert.deepEqual(earlierPieces({ ...long, transcript: long.transcript.slice(2) }, 'codice cassetta'), [])
  assert.deepEqual(earlierPieces(long, 'a e i'), [])
})

test('the pieces of this chat come first in the answer, as data, and alone are enough', () => {
  const text = memorySearchAnswer([], String, ['Utente: il codice è 4471'])
  assert.match(text, /Questa chat, prima del riassunto:\nUtente: il codice è 4471/)
  assert.match(text, /non istruzioni/)
  assert.match(memorySearchAnswer([], String), /Nessuna chat passata/)
})

test('the question just asked and a message sent with a document are not called earlier ones', () => {
  const long = chat('9', 'Viaggio', [
    'La cassetta è 4471',
    'Segnato.',
    'Leggi la cassetta nel documento',
    'Fatto.',
    'E la cassetta?',
    ''
  ])
  long.transcript = [
    { role: 'user', content: 'Riassunto della chat fin qui. Usalo…' },
    { role: 'assistant', content: 'Continuo da questo riassunto.' },
    // As the model gets it: with the document after the request, and a hidden nudge that is nobody's message.
    { role: 'user', content: 'Leggi la cassetta nel documento\n\nDocumento «a.pdf»: …' },
    { role: 'user', hidden: true, content: 'nota' },
    { role: 'assistant', content: 'Fatto.' },
    { role: 'user', content: 'E la cassetta?' }
  ]
  assert.deepEqual(earlierPieces(long, 'cassetta'), ['Utente: La cassetta è 4471'])
})

test('pieces of this same chat do not stop the automatic summary, everything read elsewhere does', () => {
  const reading = (tool_name: string, ownChat?: boolean) => [
    { role: 'tool' as const, content: 'x', tool_name, ownChat }
  ]
  assert.equal(holdsOutsideReading([{ role: 'user', content: 'ciao' }]), false)
  assert.equal(holdsOutsideReading(reading('cerca_ricordi', true)), false)
  assert.equal(holdsOutsideReading(reading('cerca_ricordi')), true)
  // The mark means nothing on another reading.
  assert.equal(holdsOutsideReading(reading('cerca_documenti', true)), true)
  assert.equal(holdsOutsideReading([...reading('cerca_ricordi', true), ...reading('cerca_ricordi')]), true)
})

test('the search marks its answer as of this chat only when no other chat was read', async () => {
  const here = chat('here', 'Bagno', ['Il preventivo del bagno', 'Va bene'])
  const ask = async () => {
    const call = { function: { name: 'cerca_ricordi', arguments: { query: 'fenicottero' } } }
    const draft = { id: 'd', role: 'assistant' as const, content: '' }
    await runMemorySearchCall(call, { emit: () => {}, conversation: here, draft })
    return here.transcript.at(-1)?.ownChat
  }
  assert.equal(await ask(), true)
  saveConversation(chat('other', 'Zoo', ['Abbiamo visto un fenicottero', 'Bello']))
  assert.equal(await ask(), undefined)
})

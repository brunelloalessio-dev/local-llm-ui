import { MAX_PROMPTS, PROMPT_TEXT_MAX } from '../src/shared/limits'
// Checks the library of prompts: what is accepted, how it is filtered and when the «/» menu opens.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { filterPrompts, normalizePrompt, normalizePrompts, slashQuery } from '../src/shared/prompts'

test('a prompt needs an id and a text; without a name the first words name it', () => {
  assert.equal(normalizePrompt({ id: 'a', nome: 'x' }), null)
  assert.equal(normalizePrompt({ id: '', nome: 'x', testo: 'y' }), null)
  assert.equal(normalizePrompt({ id: 'a', nome: 'x', testo: '   ' }), null)
  assert.equal(normalizePrompt('text'), null)
  assert.deepEqual(normalizePrompt({ id: 'a', nome: '  Riassunto ', testo: ' Riassumi ' }), {
    id: 'a',
    nome: 'Riassunto',
    testo: 'Riassumi'
  })
  assert.equal(normalizePrompt({ id: 'a', nome: '', testo: 'Scrivi   una\nemail' })?.nome, 'Scrivi una email')
})

test('a text that is too long is refused, not cut', () => {
  assert.equal(normalizePrompt({ id: 'a', nome: 'x', testo: 'y'.repeat(PROMPT_TEXT_MAX + 1) }), null)
  assert.equal(normalizePrompt({ id: 'a', nome: 'x'.repeat(81), testo: 'y' }), null)
})

test('a list drops invalid and repeated ones and stops at the limit', () => {
  const many = Array.from({ length: MAX_PROMPTS + 5 }, (_, n) => ({ id: `p${n}`, nome: 'n', testo: 't' }))
  assert.equal(normalizePrompts(many).length, MAX_PROMPTS)
  const list = normalizePrompts([{ id: 'a', nome: 'x', testo: 'y' }, { id: 'a', nome: 'z', testo: 'w' }, null, 3])
  assert.deepEqual(
    list.map((item) => item.nome),
    ['x']
  )
  assert.deepEqual(normalizePrompts('nope'), [])
})

test('the filter puts names that start with the words first, then names, then texts', () => {
  const library = [
    { id: '1', nome: 'Email formale', testo: 'Scrivi una lettera' },
    { id: '2', nome: 'Traduci', testo: 'Traduci in inglese una email' },
    { id: '3', nome: 'Una email breve', testo: 'Rispondi' }
  ]
  assert.deepEqual(
    filterPrompts(library, 'email').map((item) => item.id),
    ['1', '3', '2']
  )
  assert.deepEqual(filterPrompts(library, '  '), library)
  assert.deepEqual(filterPrompts(library, 'zzz'), [])
})

test('the «/» menu opens only on a slash and one word at the start of the message', () => {
  assert.equal(slashQuery('/'), '')
  assert.equal(slashQuery('/ri'), 'ri')
  assert.equal(slashQuery('/ri e poi'), null)
  assert.equal(slashQuery('ciao /ri'), null)
  assert.equal(slashQuery('/usr/bin'), null)
  assert.equal(slashQuery(''), null)
})

test('after a compaction «Dirama» is possible only from the last answer', async () => {
  const { branchBlocked, turnsFromSummary } = await import('../src/shared/summary')
  const messages = [
    { id: 'u1', role: 'user' },
    { id: 'a1', role: 'assistant' },
    { id: 'u2', role: 'user' },
    { id: 'a2', role: 'assistant' }
  ]
  const plain = [{ role: 'user' as const, content: 'ciao' }]
  assert.equal(branchBlocked(plain, messages, 'a1'), false)
  const compacted = [...turnsFromSummary('x'), ...plain]
  assert.equal(branchBlocked(compacted, messages, 'a1'), true)
  assert.equal(branchBlocked(compacted, messages, 'a2'), false)
})

test('the warning about a page left out of memory is only for a message that is about a page', async () => {
  const { namesPage } = await import('../src/shared/retention')
  const pages = ['Bonus mobili 2026 - Agenzia delle Entrate']
  assert.equal(namesPage('cosa dice la pagina sul bonus?', pages), true)
  assert.equal(namesPage('Riassumi il sito', pages), true)
  assert.equal(namesPage('e per le agenzie delle entrate?', pages), true)
  assert.equal(namesPage('Scrivimi una poesia sul mare', pages), false)
})

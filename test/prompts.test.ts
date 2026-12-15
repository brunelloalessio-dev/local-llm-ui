import { MAX_PROMPTS, PROMPT_TEXT_MAX } from '../src/shared/limits'
// Checks the library of prompts: what is accepted, how it is filtered and when the «/» menu opens.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  asksForExamples,
  filterPrompts,
  normalizePrompt,
  normalizePrompts,
  procedureNote,
  slashQuery
} from '../src/shared/prompts'
import { readProcedureFile, writeProcedureFile } from '../src/shared/procedureFile'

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
  // Only the whole word opens the examples: a prompt called «Esame» is still found by «/es».
  assert.equal(asksForExamples(slashQuery('/esempi')), true)
  assert.equal(asksForExamples(slashQuery('/Examples')), true)
  assert.equal(asksForExamples(slashQuery('/es')), false)
  assert.equal(asksForExamples(null), false)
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

test('a procedure keeps its flag and a one-line description; a plain prompt keeps neither', () => {
  const procedure = normalizePrompt({
    id: 'p',
    nome: 'Chiusura',
    testo: '1. Leggi\n2. Somma',
    procedure: true,
    description: '  Chiude   il\nmese '
  })
  assert.deepEqual(procedure, {
    id: 'p',
    nome: 'Chiusura',
    testo: '1. Leggi\n2. Somma',
    procedure: true,
    description: 'Chiude il mese'
  })
  assert.deepEqual(normalizePrompt({ id: 'a', nome: 'x', testo: 'y', description: 'z', procedure: 'yes' }), {
    id: 'a',
    nome: 'x',
    testo: 'y'
  })
  assert.equal(normalizePrompt({ id: 'a', nome: 'x', testo: 'y', procedure: true })?.description, undefined)
})

test('the filter also looks at the description of a procedure', () => {
  const library = [
    { id: '1', nome: 'Chiusura', testo: '1. Leggi', procedure: true, description: 'Prepara il bilancio' },
    { id: '2', nome: 'Altro', testo: 'Altro' }
  ]
  assert.deepEqual(
    filterPrompts(library, 'bilancio').map((item) => item.id),
    ['1']
  )
})

test('the note for the model carries the name and the steps, and says whose they are', () => {
  const note = procedureNote({ id: '1', nome: 'Chiusura', testo: '1. Leggi', procedure: true })
  assert.ok(note.startsWith('\n\n['))
  assert.ok(note.includes('«Chiusura»') && note.includes('1. Leggi'))
  assert.ok(note.includes('lingua di chi ha scritto'))
})

test('a file with a header gives name, description and steps', () => {
  const read = readProcedureFile(
    '---\nname: chiusura-del-mese\ndescription: "Chiude: il mese"\n---\n\n1. Leggi\n2. Somma\n'
  )
  assert.deepEqual(read, {
    ok: true,
    nome: 'Chiusura del mese',
    description: 'Chiude: il mese',
    testo: '1. Leggi\n2. Somma'
  })
})

test('a file without a header is named by its first line; an empty or too long one is refused', () => {
  const read = readProcedureFile('Riassumi in tre punti\nPoi elenca le scadenze')
  assert.equal(read.ok && read.nome, 'Riassumi in tre punti')
  assert.deepEqual(readProcedureFile('---\nname: x\n---\n  \n'), { ok: false, why: 'empty' })
  assert.deepEqual(readProcedureFile('y'.repeat(PROMPT_TEXT_MAX + 1)), { ok: false, why: 'long' })
})

test('a procedure written to a file reads back the same', () => {
  const original = {
    id: '1',
    nome: 'Chiusura del mese',
    testo: '1. Leggi',
    procedure: true,
    description: 'Chiude: il mese'
  }
  const file = writeProcedureFile(original)
  assert.equal(file.name, 'chiusura-del-mese')
  const read = readProcedureFile(file.content)
  assert.deepEqual(read, { ok: true, nome: 'Chiusura del mese', description: 'Chiude: il mese', testo: '1. Leggi' })
})

test('a header with a folded description, or an empty header, is read', () => {
  const folded = readProcedureFile(
    '---\nname: a\ndescription: >\n  Prepara il\n  riepilogo\nlicense: MIT\n---\n1. Leggi'
  )
  assert.deepEqual(folded, { ok: true, nome: 'A', description: 'Prepara il riepilogo', testo: '1. Leggi' })
  assert.deepEqual(readProcedureFile('---\n---\nSomma i conti'), {
    ok: true,
    nome: 'Somma i conti',
    description: '',
    testo: 'Somma i conti'
  })
})

test('a procedure with a notebook keeps its notes, and tells the model', () => {
  const kept = normalizePrompt({
    id: 'a',
    nome: 'Spesa',
    testo: '1. Leggi',
    procedure: true,
    notebook: true,
    notes: 'Latte'
  })
  assert.equal(kept?.notes, 'Latte')
  assert.match(procedureNote(kept!), /Taccuino di questa procedura[\s\S]*Latte/)
  // Without the switch the notes are dropped and the model is not told about a notebook.
  const closed = normalizePrompt({ id: 'a', nome: 'Spesa', testo: '1. Leggi', procedure: true, notes: 'Latte' })
  assert.equal(closed?.notes, undefined)
  assert.doesNotMatch(procedureNote(closed!), /Taccuino/)
})

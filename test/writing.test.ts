// The text written with Fioca: how it is kept, and the changes the model proposes on it.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  fromModel,
  nameFrom,
  readRuns,
  readWriting,
  wordsOf,
  writeWriting,
  type WritingBlock
} from '../src/shared/writing'
import { changesIn, markChanges, rebase, settle, textNow, textThen } from '../src/shared/writingDiff'

const LETTER =
  '# Rumori in cortile\n\nVi scrivo per lamentarmi sui rumori della sera.\n\nPropongo di:\n\n- chiudere il cancello alle 22'

test('a text is read and written back the same', () => {
  const blocks = readWriting(LETTER)
  assert.deepEqual(
    blocks.map((block) => block.kind),
    ['h1', 'p', 'p', 'bullet']
  )
  assert.equal(writeWriting(blocks), LETTER)
  assert.deepEqual(readWriting(''), [])
})

test('characters that look like Markdown stay the words of the person', () => {
  const words = [
    '2 * 3 * 4',
    '*',
    '- non un elenco',
    '1. gennaio',
    '# cancelletto',
    'C:\\dir\\*',
    '  • punto',
    '---',
    '3)',
    '\\- x'
  ]
  const blocks: WritingBlock[] = words.map((text) => ({ kind: 'p', runs: [{ text }] }))
  assert.deepEqual(readWriting(writeWriting(blocks)), blocks)
})

test('bold and italic survive next to each other, and a lone star is a star', () => {
  assert.deepEqual(readRuns('un **bel** *giorno*'), [
    { text: 'un ' },
    { text: 'bel', bold: true },
    { text: ' ' },
    { text: 'giorno', italic: true }
  ])
  assert.deepEqual(readRuns('5 * 3 e **aperto'), [{ text: '5 * 3 e **aperto' }])
})

test('no word is lost whatever is written', () => {
  // A fixed sequence, so that a failure comes back the same.
  let seed = 7
  const pick = (n: number) => (seed = (seed * 48271) % 2147483647) % n
  const bits = ['ciao', ' ', '*', '**', '\\', '- ', '1. ', '# ', '\n', '.', 'è', '  ', '_', '+ ', '\n\n', '•']
  const flat = (blocks: WritingBlock[]) => blocks.map(wordsOf).join('').replace(/\s+/g, '')
  for (let round = 0; round < 4000; round += 1) {
    const blocks: WritingBlock[] = Array.from({ length: 1 + pick(4) }, () => ({
      kind: (['p', 'h1', 'h2', 'bullet', 'number'] as const)[pick(5)],
      runs: Array.from({ length: pick(4) }, () => ({
        text: Array.from({ length: 1 + pick(4) }, () => bits[pick(bits.length)]).join(''),
        ...(pick(3) === 0 && { bold: true as const }),
        ...(pick(3) === 0 && { italic: true as const })
      }))
    }))
    const text = writeWriting(blocks)
    assert.equal(flat(readWriting(text)), flat(blocks), JSON.stringify(blocks))
    // Written again it does not move any more.
    assert.equal(writeWriting(readWriting(text)), text, JSON.stringify(blocks))
  }
})

test('changes are found word by word, and none goes in without a yes', () => {
  const revised = LETTER.replace('lamentarmi', 'chiedere una mano') + '\n- avvisare prima delle feste'
  const blocks = markChanges(LETTER, revised)
  assert.equal(changesIn(blocks), 2)
  assert.equal(textNow(blocks), LETTER)
  assert.equal(textThen(blocks), revised)
  assert.equal(textNow(settle(blocks, 1, true)), `${LETTER}\n- avvisare prima delle feste`)
  assert.equal(textThen(settle(blocks, 0, false)), `${LETTER}\n- avvisare prima delle feste`)
})

test('a paragraph written from scratch is one change with the one it replaces', () => {
  const blocks = markChanges('Uno due tre.\n\nResto.', 'Tutt’altra cosa qui.\n\nResto.')
  assert.equal(changesIn(blocks), 1)
  assert.equal(textNow(settle(blocks, 0, true)), 'Tutt’altra cosa qui.\n\nResto.')
  assert.equal(textNow(settle(blocks, 0, false)), 'Uno due tre.\n\nResto.')
  // A paragraph that becomes a title is one change too.
  assert.equal(changesIn(markChanges('Titolo\n\nResto.', '# Titolo\n\nResto.')), 1)
})

test('an empty sheet takes a whole text, and empty paragraphs are not changes', () => {
  assert.equal(changesIn(markChanges('', LETTER)), 4)
  assert.equal(textThen(markChanges('\n\n', LETTER)), LETTER)
  assert.equal(textNow(markChanges('Uno.\n\n\n\nDue.', 'Uno.\n\nDue.')), 'Uno.\n\n\n\nDue.')
  assert.equal(changesIn(markChanges('Uno.\n\n\n\nDue.', 'Uno.\n\nDue.')), 0)
})

test('what the person writes inside a change stays, whatever is decided', () => {
  const [block] = markChanges('Uno due.', 'Uno tre quattro.')
  const runs = block.runs.flatMap((run) => (run.change?.kind === 'ins' ? [run, { text: ' MIO' }] : [run]))
  for (const accept of [true, false]) assert.match(textNow(settle([{ ...block, runs }], null, accept)), /MIO/)
})

test('a proposal is carried over to a text changed meanwhile', () => {
  const base = 'Uno due tre quattro.\n\nSecondo paragrafo qui.\n\nTerzo.'
  const revised = 'Uno due tre cinque.\n\nSecondo paragrafo là.\n\nTerzo.\n\nSaluti.'
  const mine = 'Uno due tre quattro.\n\nSecondo paragrafo qui, e altro mio.\n\nTerzo.\n\nMio in fondo.'
  const carried = rebase(base, revised, mine)
  assert.equal(
    carried,
    'Uno due tre cinque.\n\nSecondo paragrafo qui, e altro mio.\n\nTerzo.\n\nSaluti.\n\nMio in fondo.'
  )
  assert.equal(rebase(base, revised, base), revised)
  assert.equal(textNow(markChanges(mine, carried)), mine)
})

test('what the model writes is cleaned, not its words', () => {
  assert.equal(fromModel('```markdown\n# A\n\n\n\nB\n---\n```'), '# A\n\nB\n---')
  assert.equal(fromModel('__Forte__\n\n---\n\nFirma: ________'), '**Forte**\n\nFirma: ________')
  assert.equal(fromModel('1995. Un anno'), '1995\\. Un anno')
  assert.equal(fromModel('Punti:\n* uno\n* due\n1) tre'), 'Punti:\n\n- uno\n- due\n\n1. tre')
})

test('a text without a name takes its first line', () => {
  assert.equal(nameFrom('\n\n# **Lettera** al condominio\n\nx', 80), 'Lettera al condominio')
  assert.equal(nameFrom('a'.repeat(90), 10), `${'a'.repeat(9)}…`)
  assert.equal(nameFrom('', 80), '')
})

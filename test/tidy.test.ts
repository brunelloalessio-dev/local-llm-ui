// What is believed of the model's proposals for the files of a folder (`shared/tidy.ts`).
import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  endingOf,
  folderChoices,
  isCopyName,
  isOldInstaller,
  isPassing,
  nameStands,
  safeName,
  TIDY_ASIDE,
  tidyAnswer,
  tidyQuestion,
  type TidyPaper
} from '../src/shared/tidy'

const BILL: TidyPaper = {
  id: 3,
  was: 'doc_8841(2).pdf',
  text: 'Luce Chiara S.p.A. Bolletta per la fornitura di energia. Periodo 01/11/2026 - 30/11/2026. Totale 84,20'
}
const answer = (...file: object[]) => JSON.stringify({ file })

test('a proposal that stands on the file is taken, with the ending the file has', () => {
  const raw = answer({ numero: 3, nome: 'Bolletta luce novembre 2026.pdf', cartella: 'Casa', sicuro: true })
  assert.deepEqual(tidyAnswer(raw, [BILL], ['Casa', 'Auto']), [
    { id: 3, was: 'doc_8841(2).pdf', name: 'Bolletta luce novembre 2026.pdf', folder: 'Casa' }
  ])
})

test('the wrong month, a number that is not there, or words from nowhere leave no tick', () => {
  assert.equal(nameStands('Bolletta luce novembre 2026', BILL), true)
  assert.equal(nameStands('Bolletta luce dicembre 2026', BILL), false)
  assert.equal(nameStands('Bolletta luce novembre 2025', BILL), false)
  assert.equal(nameStands('Contratto palestra', BILL), false)
  assert.equal(nameStands('2026', BILL), false)
  // The paper is in another language than the name.
  const statement = { was: 'stmt.pdf', text: 'Bank statement, period 1 October 2026 to 31 October 2026.' }
  assert.equal(nameStands('Bank statement ottobre 2026', statement), true)
  assert.equal(nameStands('Bank statement novembre 2026', statement), false)
  const [item] = tidyAnswer(
    answer({ numero: 3, nome: 'Bolletta gas 99', cartella: 'Casa', sicuro: true }),
    [BILL],
    ['Casa']
  )!
  assert.equal(item.doubt, 'unsure')
})

test('a file forgotten, answered twice, or put in a folder of the model’s own stays where it is', () => {
  const papers = [1, 2, 4].map((id) => ({ ...BILL, id }))
  const row = { nome: 'Bolletta luce', cartella: 'Casa', sicuro: true }
  const items = tidyAnswer(
    answer({ ...row, numero: 1, cartella: '../../Library' }, { ...row, numero: 2 }, { ...row, numero: 2 }),
    papers,
    ['Casa']
  )!
  assert.deepEqual(
    items.map(({ id, name, doubt }) => [id, name, doubt]),
    [
      [1, undefined, 'unknown'],
      [2, undefined, 'unknown'],
      [4, undefined, 'unknown']
    ]
  )
  assert.equal(tidyAnswer('non so', papers, ['Casa']), null)
})

test('a name can never be a path, nor one a computer refuses', () => {
  assert.equal(safeName('../../etc/passwd'), 'etc passwd')
  assert.equal(safeName('..'), '')
  assert.equal(safeName('C:\\Windows\\x'), 'C Windows x')
  assert.equal(safeName('.nascosto'), 'nascosto')
  assert.equal(safeName('CON'), '')
  assert.equal(safeName('fattura\u202Efdp.exe'), 'fattura fdp.exe')
  assert.ok(safeName('x'.repeat(500)).length <= 90)
  // An ending is not a way to change what a file is.
  const [item] = tidyAnswer(
    answer({ numero: 3, nome: 'Bolletta luce.command', cartella: 'Casa', sicuro: true }),
    [BILL],
    ['Casa']
  )!
  assert.equal(item.name, 'Bolletta luce.command.pdf')
})

test('the folders already there come first, once, and hidden ones are not offered', () => {
  assert.deepEqual(folderChoices(['casa', 'Foto', '.git'], 'it').slice(0, 3), ['casa', 'Foto', 'Auto'])
  // After the first time it is there: a good paper must not be offered it, in any language.
  for (const aside of [...Object.values(TIDY_ASIDE), 'da buttare'])
    assert.equal(folderChoices([aside, 'Foto'], 'it').includes(aside), false)
})

test('files still arriving are left out, and only an old installer is put aside', () => {
  assert.deepEqual(['a.pdf.crdownload', '.DS_Store', '~$lettera.docx', 'desktop.ini', 'a.pdf'].map(isPassing), [
    true,
    true,
    true,
    true,
    false
  ])
  const now = Date.now()
  assert.equal(isOldInstaller('Fioca.dmg', now - 30 * 86_400_000, now), true)
  assert.equal(isOldInstaller('Fioca.dmg', now - 86_400_000, now), false)
  assert.equal(isOldInstaller('lettera.pdf', 0, now), false)
  assert.deepEqual(['a.tar.gz', 'B.PDF', 'senza', 'v1.2 finale'].map(endingOf), ['.tar.gz', '.PDF', '', ''])
})

test('the question names each file by its number', () => {
  const asked = tidyQuestion([BILL], ['Casa', 'Auto'])
  assert.match(asked, /^Cartelle: Casa; Auto\n\nFile 3\nNome di adesso: doc_8841\(2\)\.pdf\nTesto:\nLuce Chiara/)
})

test('only a name a computer gives to a second copy is one', () => {
  for (const name of [
    'conto (1).pdf',
    'conto copia.pdf',
    'conto copia 2.pdf',
    'conto - Copy.pdf',
    'conto - Copy (2).pdf',
    'a (12).tar.gz'
  ])
    assert.equal(isCopyName(name), true, name)
  for (const name of ['copia firmata.pdf', 'contratto.pdf', 'copia.pdf', 'conto 2.pdf', 'conto (2026).pdf'])
    assert.equal(isCopyName(name), false, name)
})

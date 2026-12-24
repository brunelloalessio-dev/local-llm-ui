// The diary on disk: nothing that was told may be lost, whatever the limits, the other files and the old lists of projects.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { addToDiary, changeDiary, forgetDiary, wroteOn } from '../src/main/diary'
import { projectDocuments, saveProjectDocuments } from '../src/main/projectDocuments'
import { getSettings, loadStore, updateSettings } from '../src/main/store'
import { DIARY_PROJECT } from '../src/shared/diary'
import { DIARY_PAGE_MAX, PROJECT_DOCUMENT_CHARS, PROJECT_DOCUMENTS_MAX } from '../src/shared/limits'
import { readProjectDocuments } from '../src/shared/projectDocuments'

loadStore()
const EVENING = new Date(2026, 11, 24, 21, 0)
const documents = () => projectDocuments(DIARY_PROJECT)
/** Starts from these documents. */
const start = (list: Parameters<typeof saveProjectDocuments>[1] = []) => saveProjectDocuments(DIARY_PROJECT, list)

test('a file somebody added is never taken for the diary, also when it begins with a day', () => {
  const file = { id: 'x', name: 'Viaggio.txt', text: '[2026-05-01] Partenza.\n\nIl resto, senza giorno.', addedAt: 1 }
  const log = { id: 'y', name: 'Registro.txt', text: '[2026-05-02] Tutto qui.', addedAt: 1 }
  start([file, log])
  assert.equal(wroteOn('2026-05-01'), false)
  const { pages } = addToDiary('Cena da Marta.', '2026-12-24', EVENING)
  assert.deepEqual(pages, [{ day: '2026-12-24', text: 'Cena da Marta.' }])
  assert.deepEqual(documents().slice(0, 2), [file, log])
  assert.equal(documents()[2].id, 'diario-2026')
})

test('what was written before the documents had an id is read, and gets one at the next page', () => {
  start([{ id: 'uuid', name: 'Diario 2026', text: '[2026-12-23, ieri] Prima pagina.', addedAt: 1 }])
  assert.equal(addToDiary('Seconda.', '2026-12-24', EVENING).pages.length, 2)
  assert.deepEqual(
    documents().map(({ id }) => id),
    ['diario-2026']
  )
})

test('a year too long for a document goes on in another, and every page is read again', () => {
  const year = Array.from({ length: 100 }, (_, at) => {
    const day = new Date(Date.UTC(2026, 0, 1 + at)).toISOString().slice(0, 10)
    return `[${day}, giorno] ${'parola '.repeat(1400)}`.trim()
  })
  start([{ id: 'diario-2026', name: 'Diario 2026', text: year.join('\n\n'), addedAt: 1 }])
  const more = Array.from({ length: 6 }, () => 'altro '.repeat(1900))
  for (const [at, text] of more.entries())
    assert.equal(addToDiary(text, '', new Date(2026, 5, 1 + at)).problem, undefined)
  assert.deepEqual(
    documents().map(({ id, name }) => [id, name]),
    [
      ['diario-2026', 'Diario 2026'],
      ['diario-2026-2', 'Diario 2026 (2)']
    ]
  )
  assert.ok(documents().every(({ text }) => text.length <= PROJECT_DOCUMENT_CHARS))
  // The next start reads them all.
  assert.equal(readProjectDocuments({ documents: documents() }).length, 2)
  assert.equal(addToDiary('', '').pages.length, 106)
})

test('past a limit nothing is written, and it says so', () => {
  start()
  addToDiary('a'.repeat(DIARY_PAGE_MAX - 5), '', EVENING)
  const kept = documents()
  assert.match(addToDiary('troppo lungo', '', EVENING).problem ?? '', /12\.000/)
  assert.match(changeDiary('2026-12-24', 'b'.repeat(DIARY_PAGE_MAX + 1)).problem ?? '', /12\.000/)
  assert.deepEqual(documents(), kept)
  start(
    Array.from({ length: PROJECT_DOCUMENTS_MAX }, (_, at) => ({
      id: `f${at}`,
      name: `${at}.txt`,
      text: 'x',
      addedAt: 1
    }))
  )
  assert.ok(addToDiary('Una pagina.', '', EVENING).problem)
  assert.equal(documents().length, PROJECT_DOCUMENTS_MAX)
})

test('told before midnight and kept after, it goes on the day it was begun', () => {
  start()
  const night = new Date(2026, 11, 25, 0, 1)
  assert.equal(addToDiary('Vigilia.', '2026-12-24', night).pages[0].day, '2026-12-24')
  assert.equal(addToDiary('Un’altra.', '2026-12-20', night).pages[0].day, '2026-12-25')
  assert.equal(addToDiary('Futuro.', '2027-01-01', night).pages[0].day, '2026-12-25')
})

test('an old list of projects does not take the pages away; deleting the project here does', () => {
  start()
  addToDiary('Da non perdere.', '', EVENING)
  const without = () => getSettings().quaderni.filter(({ id }) => id !== DIARY_PROJECT)
  updateSettings({ quaderni: without() })
  assert.equal(wroteOn('2026-12-24'), true)
  // The next page brings the project back, with all of them.
  assert.equal(addToDiary('Ancora.', '2026-12-24', new Date(2026, 11, 25)).pages.length, 1)
  forgetDiary()
  assert.equal(wroteOn('2026-12-24'), true)
  updateSettings({ quaderni: without() })
  forgetDiary()
  assert.equal(wroteOn('2026-12-24'), false)
})

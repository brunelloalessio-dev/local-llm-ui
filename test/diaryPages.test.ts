// The diary on disk, through the same calls as the window: a page kept, added to, written again and taken away, and what
// it does when the chats are locked. The data folder is a temporary one (see `fake-electron.mjs`).
import assert from 'node:assert/strict'
import { beforeEach, test } from 'node:test'
import { ipcMain } from 'electron'
import { localDay } from '../src/shared/dayKey'
import { DIARY_PROJECT, type DiaryAnswer, sameDayBefore } from '../src/shared/diary'
import { MAX_PROJECTS, PROJECT_DOCUMENTS_MAX } from '../src/shared/limits'
import { TESTI } from '../src/shared/lingue/index'

type Call = (event: null, ...given: unknown[]) => DiaryAnswer
const calls = new Map<string, Call>()
// The real one registers the calls of the window: here they are kept, to make them by hand.
;(ipcMain as unknown as { handle: (name: string, call: Call) => void }).handle = (name, call) =>
  void calls.set(name, call)
const { wroteOn } = await import('../src/main/diary')
const { projectDocuments, saveProjectDocuments } = await import('../src/main/projectDocuments')
const { setLocked } = await import('../src/main/storage/dataKey')
const { getSettings, loadStore, updateSettings } = await import('../src/main/store')

loadStore()
const first = getSettings().quaderni
/** Makes a call as the window does. */
const ask = (name: string, ...given: unknown[]): DiaryAnswer => calls.get(`diary:${name}`)!(null, ...given)
/** Puts a document in the project of the diary, beside what is there. */
const put = (id: string, name: string, text: string): void =>
  saveProjectDocuments(DIARY_PROJECT, [...projectDocuments(DIARY_PROJECT), { id, name, text, addedAt: 1 }])

beforeEach(() => {
  setLocked(false)
  saveProjectDocuments(DIARY_PROJECT, [])
  updateSettings({ quaderni: first })
})

test('the first page makes the project, and a second time the same day goes under the first', () => {
  // ! The day is asked twice: at midnight between the two calls it may change.
  const before = localDay()
  assert.deepEqual(ask('read'), { pages: [] })
  assert.equal(ask('add', 'Oggi ho piantato i pomodori.').problem, undefined)
  const { pages } = ask('add', '  Poi è piovuto.  ')
  if (localDay() !== before) return
  assert.deepEqual(pages, [{ day: before, text: 'Oggi ho piantato i pomodori.\nPoi è piovuto.' }])
  assert.equal(wroteOn(before), true)
  assert.equal(getSettings().quaderni.filter(({ id }) => id === DIARY_PROJECT).length, 1)
  assert.deepEqual(
    projectDocuments(DIARY_PROJECT).map(({ name }) => name.includes(before.slice(0, 4))),
    [true]
  )
})

test('an empty page, or something that is not a text, writes nothing and makes no project', () => {
  for (const wrong of ['', '  \n ', null, 3, { text: 'ciao' }]) assert.deepEqual(ask('add', wrong), { pages: [] })
  assert.ok(!getSettings().quaderni.some(({ id }) => id === DIARY_PROJECT))
})

test('each year has its document, and changing one leaves the others alone', () => {
  put('old', 'Diario 2024', '[2024-12-31, martedì 31 dicembre 2024] Brindisi in terrazza.')
  put('mine', 'Ricette della nonna', 'Un foglio che non è del diario.')
  ask('add', 'Una pagina di quest’anno.')
  assert.equal(projectDocuments(DIARY_PROJECT).length, 3)
  const { pages } = ask('change', '2024-12-31', 'Brindisi in cucina.')
  assert.deepEqual(pages.at(-1), { day: '2024-12-31', text: 'Brindisi in cucina.' })
  const now = projectDocuments(DIARY_PROJECT)
  // From the first change on, the document of a year is known by its id.
  assert.match(now.find(({ id }) => id === 'diario-2024')?.text ?? '', /^\[2024-12-31, .+\] Brindisi in cucina\.$/)
  assert.equal(now.find(({ id }) => id === 'mine')?.text, 'Un foglio che non è del diario.')
})

test('a page emptied goes away, with its document when it was the last of the year', () => {
  put('old', 'Diario 2024', '[2024-03-31, domenica 31 marzo 2024] Primo mare.')
  assert.deepEqual(ask('change', '2024-03-31', ' '), { pages: [] })
  assert.deepEqual(projectDocuments(DIARY_PROJECT), [])
})

test('a wrong day, or one without a page, changes nothing', () => {
  put('old', 'Diario 2024', '[2024-03-31, domenica 31 marzo 2024] Primo mare.')
  for (const day of ['2024-02-30', '2024-04-01', '../2024', null, 20240331]) {
    assert.deepEqual(ask('change', day, 'Una pagina inventata.').pages, [{ day: '2024-03-31', text: 'Primo mare.' }])
  }
})

test('with the chats locked nothing is shown and nothing is written', () => {
  put('old', 'Diario 2024', '[2024-03-31, domenica 31 marzo 2024] Primo mare.')
  setLocked(true)
  const problem = TESTI.it.projectDocuments.locked
  assert.deepEqual(ask('read'), { pages: [], problem })
  assert.deepEqual(ask('add', 'Una riga.'), { pages: [], problem })
  setLocked(false)
  assert.deepEqual(ask('read').pages, [{ day: '2024-03-31', text: 'Primo mare.' }])
})

test('too many projects, or a project already full, are said and the page is not half kept', () => {
  const many = Array.from({ length: MAX_PROJECTS }, (_, i) => ({ id: `p${i}`, nome: `P${i}`, nota: '' }))
  updateSettings({ quaderni: [first[0], ...many] })
  assert.deepEqual(ask('add', 'Una riga.'), { pages: [], problem: TESTI.it.barra.troppiProgetti(MAX_PROJECTS) })
  assert.deepEqual(projectDocuments(DIARY_PROJECT), [])
  updateSettings({ quaderni: first })
  saveProjectDocuments(
    DIARY_PROJECT,
    Array.from({ length: PROJECT_DOCUMENTS_MAX }, (_, i) => ({ id: `${i}`, name: `F${i}`, text: 'x', addedAt: 1 }))
  )
  assert.equal(ask('add', 'Una riga.').problem, TESTI.it.projectDocuments.full(PROJECT_DOCUMENTS_MAX))
  assert.equal(projectDocuments(DIARY_PROJECT).length, PROJECT_DOCUMENTS_MAX)
})

test('the same day a month and a year before', () => {
  const pages = ['2026-11-24', '2025-12-24', '2026-12-23', '2026-12-31'].map((day) => ({ day, text: day }))
  assert.deepEqual(
    sameDayBefore(pages, '2026-12-24').map(({ ago, page }) => [ago, page.day]),
    [
      ['month', '2026-11-24'],
      ['year', '2025-12-24']
    ]
  )
  // 31 April is not there, and January goes back to December.
  assert.deepEqual(sameDayBefore(pages, '2026-05-31'), [])
  assert.equal(sameDayBefore(pages, '2027-01-31')[0].page.day, '2026-12-31')
})

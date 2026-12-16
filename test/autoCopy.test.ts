import assert from 'node:assert/strict'
import test from 'node:test'
import { copiesToRemove, copyDay, copyFileName, copyNames, isCopyDue } from '../src/shared/autoCopy'

const day = (y: number, m: number, d: number) => new Date(y, m - 1, d, 12).getTime()

test('the copy name follows the local date', () => {
  assert.equal(copyFileName(new Date(2026, 11, 9)), 'fioca-chat-2026-12-09.json')
  assert.equal(copyDay('fioca-chat-2026-12-09.json'), new Date(2026, 11, 9).getTime())
  assert.equal(copyDay('dati-2026-12-09.json'), null)
})

test('only files named like a copy count', () => {
  const names = [
    'foto.jpg',
    'fioca-chat-2026-12-02.json',
    'fioca-chat-2026-12-02.json.tmp',
    'fioca-chat-2026-11-25.json'
  ]
  assert.deepEqual(copyNames(names), ['fioca-chat-2026-11-25.json', 'fioca-chat-2026-12-02.json'])
})

test('a copy is due with none, or when the newest is a week old', () => {
  assert.equal(isCopyDue([]), true)
  assert.equal(isCopyDue(['foto.jpg'], day(2026, 12, 9)), true)
  const names = ['fioca-chat-2026-12-02.json']
  assert.equal(isCopyDue(names, day(2026, 12, 8)), false)
  assert.equal(isCopyDue(names, day(2026, 12, 9)), true)
})

test('the four newest copies stay and the others are removed, nothing else', () => {
  const names = ['a.txt', ...[1, 2, 3, 4, 5, 6].map((n) => `fioca-chat-2026-11-0${n}.json`)]
  assert.deepEqual(copiesToRemove(names), ['fioca-chat-2026-11-01.json', 'fioca-chat-2026-11-02.json'])
  assert.deepEqual(copiesToRemove(names.slice(0, 4)), [])
})

// The part that touches the disk, with a folder of its own and the fake Electron.
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { autoCopyStatus, checkAutoCopy } from '../src/main/autoCopy'
import { createConversation, loadStore, renameConversation, updateSettings } from '../src/main/store'

test('the weekly copy is written once, rotated, and never creates a missing folder', () => {
  loadStore()
  renameConversation(createConversation().id, 'Prova')
  const root = mkdtempSync(join(tmpdir(), 'fioca-copy-'))
  const folder = join(root, 'copie')

  // A folder that is not there (a disk not plugged in) is reported and left alone.
  updateSettings({ autoCopyFolder: folder })
  checkAutoCopy(new Date(2026, 11, 9))
  assert.equal(autoCopyStatus().error, 'missing')
  assert.deepEqual(readdirSync(root), [])

  mkdirSync(folder)
  writeFileSync(join(folder, 'mie-foto.txt'), 'non toccare')
  for (const old of ['2026-10-01', '2026-10-08', '2026-10-15', '2026-10-22']) {
    writeFileSync(join(folder, `fioca-chat-${old}.json`), '{}')
  }
  checkAutoCopy(new Date(2026, 11, 9))
  assert.deepEqual(readdirSync(folder).sort(), [
    'fioca-chat-2026-10-08.json',
    'fioca-chat-2026-10-15.json',
    'fioca-chat-2026-10-22.json',
    'fioca-chat-2026-12-09.json',
    'mie-foto.txt'
  ])
  const copy = JSON.parse(readFileSync(join(folder, 'fioca-chat-2026-12-09.json'), 'utf8'))
  assert.equal(copy.lume, 1)
  assert.equal(autoCopyStatus().error, '')
  assert.equal(autoCopyStatus().chats, 1)

  // A newest copy that no longer opens is said.
  writeFileSync(join(folder, 'fioca-chat-2026-12-09.json'), '{"lume":1,"conversations":[')
  checkAutoCopy(new Date(2026, 11, 9, 13))
  assert.deepEqual([autoCopyStatus().error, autoCopyStatus().chats], ['unreadable', null])

  // Not due again the next day.
  writeFileSync(join(folder, 'fioca-chat-2026-12-09.json'), JSON.stringify(copy))
  checkAutoCopy(new Date(2026, 11, 10))
  assert.equal(autoCopyStatus().error, '')
  assert.equal(readdirSync(folder).length, 5)

  // Off: nothing happens.
  updateSettings({ autoCopyFolder: '' })
  checkAutoCopy(new Date(2027, 0, 20))
  assert.equal(readdirSync(folder).length, 5)
})

test('impossible and future dates do not stop the copies', () => {
  assert.equal(copyDay('fioca-chat-2026-99-99.json'), null)
  assert.equal(isCopyDue(['fioca-chat-2026-99-99.json'], day(2026, 12, 9)), true)
  assert.equal(isCopyDue(['fioca-chat-2030-01-01.json'], day(2026, 12, 9)), true)
})

test('an iCloud placeholder still counts as its copy and can be removed', () => {
  const names = ['.fioca-chat-2026-11-01.json.icloud', 'fioca-chat-2026-11-08.json', 'fioca-chat-2026-11-15.json']
  assert.equal(copyDay('.fioca-chat-2026-11-01.json.icloud'), new Date(2026, 10, 1).getTime())
  assert.deepEqual(copyNames(names), names)
  assert.equal(isCopyDue(['.fioca-chat-2026-12-08.json.icloud'], day(2026, 12, 9)), false)
})

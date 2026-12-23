// Checks restoring a backup copy: what is there now is saved first, long chats come back whole and
// what does not come back is counted.
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { test } from 'node:test'
import { app } from 'electron'
import {
  createConversation,
  exportArchive,
  getConversation,
  getState,
  importArchive,
  loadStore,
  saveConversation,
  updateSettings
} from '../src/main/store'
import type { BackupFile, Conversation } from '../src/shared/types'
import { readBackup } from '../src/shared/backup'

loadStore()

/** The folder of the backups, inside the temporary data. */
const folder = () => join(app.getPath('userData'), 'backup')
/** Names of the files saved just before a restore, oldest first. */
const safetyCopies = () =>
  readdirSync(folder())
    .filter((name) => name.startsWith('prima-di-rimettere-'))
    .sort()
/** A copy of the current archive with no chats. */
const emptyCopy = (): BackupFile => ({ ...structuredClone(exportArchive()), conversations: [] })

/**
 * A saved chat.
 *
 * @param title Title, also the prefix of the message ids.
 * @param count How many messages.
 */
function chat(title: string, count = 1): Conversation {
  const created = getConversation(createConversation().id)!
  created.title = title
  for (let i = 0; i < count; i += 1)
    created.messages.push({ id: `${title}-${i}`, role: i % 2 ? 'assistant' : 'user', content: 'x' })
  saveConversation(created)
  return created
}

test('before restoring a copy, what is there now stays in a file that can be restored', () => {
  chat('Scritta oggi')
  assert.deepEqual(importArchive(emptyCopy()), { ok: true, scartate: 0, scadute: 0 })
  assert.equal(getState().conversations.length, 0)
  const saved = JSON.parse(readFileSync(join(folder(), safetyCopies().at(-1)!), 'utf8'))
  assert.equal(saved.lume, 1)
  assert.ok(importArchive(saved).ok)
  assert.ok(getState().conversations.some((item) => item.title === 'Scritta oggi'))
})

test('of those copies the last three remain', async () => {
  for (let i = 0; i < 5; i += 1) {
    // The file names carry the time: a short wait keeps them apart.
    await new Promise((resolve) => setTimeout(resolve, 3))
    importArchive(emptyCopy())
  }
  assert.equal(safetyCopies().length, 3)
})

test('a very long chat comes back whole', () => {
  chat('Lunga', 1200)
  const copy = structuredClone(exportArchive())
  assert.ok(importArchive(copy).ok)
  assert.equal(getState().conversations.find((item) => item.title === 'Lunga')?.messages.length, 1200)
})

test('votes on answers come back, and only on answers', () => {
  const voted = chat('Votata', 2)
  voted.messages[1].feedback = 'good'
  saveConversation(voted)
  const copy = structuredClone(exportArchive())
  const saved = copy.conversations.find((item) => item.title === 'Votata')!
  Object.assign(saved.messages[0], { feedback: 'bad' })
  assert.ok(importArchive(copy).ok)
  const back = getState().conversations.find((item) => item.title === 'Votata')!
  assert.equal(back.messages[1].feedback, 'good')
  assert.equal(back.messages[0].feedback, undefined)
})

test('what does not come back is counted', () => {
  updateSettings({ retentionDays: 30 })
  const copy = emptyCopy()
  const old = { ...chat('Vecchia'), updatedAt: Date.now() - 90 * 86_400_000 }
  copy.conversations = [structuredClone(old), { id: 'rotta' } as Conversation]
  assert.deepEqual(importArchive(copy), { ok: true, scartate: 1, scadute: 1 })
})

test('a file that is not a copy touches nothing', () => {
  const before = safetyCopies().length
  assert.equal(importArchive({ altro: true }).ok, false)
  assert.equal(safetyCopies().length, before)
})

test('the lists to tick travel in a copy, and a copy without them leaves the lists of now', async () => {
  const { addListItem, getLists } = await import('../src/main/tickLists')
  assert.ok(addListItem('Spesa', 'latte'))
  const copy = structuredClone(exportArchive())
  assert.equal(copy.lists?.[0].items[0].text, 'latte')
  assert.ok(addListItem('Spesa', 'pane'))
  assert.ok(importArchive(copy).ok)
  assert.deepEqual(
    getLists()[0].items.map((item) => item.text),
    ['latte']
  )
  const { lists: _gone, ...older } = copy
  assert.ok(importArchive(older).ok)
  assert.equal(getLists()[0].items.length, 1)
})

test('the names of the colours travel with a copy, and an older copy leaves those of now', () => {
  const copy = { lume: 1, quaderni: [], quadernoId: '', conversations: [] }
  const read = readBackup({ ...copy, tagNames: { red: 'Lavoro', pink: 'x' } })
  assert.deepEqual(read.ok && read.file.tagNames, { red: 'Lavoro' })
  const older = readBackup(copy)
  assert.ok(older.ok && !('tagNames' in older.file))
})

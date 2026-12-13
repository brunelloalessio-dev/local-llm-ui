// The copy made before a new version, and putting a copy of the data file back.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createConversation, getConversation, importArchive, loadStore, saveConversation } from '../src/main/store'
import { copyBeforeUpdate, localCopies, readLocalCopy } from '../src/main/storage/updateCopy'

loadStore()

test('a new version copies the data once, and that copy restores the chats', () => {
  const chat = createConversation({ attiva: true })
  chat.title = 'Da ritrovare'
  chat.messages = [{ id: 'a', role: 'user', content: 'ciao' }]
  saveConversation(chat)

  copyBeforeUpdate('9.0.0')
  copyBeforeUpdate('9.0.0')
  const copies = localCopies().filter((copy) => copy.version)
  assert.deepEqual(
    copies.map((copy) => copy.version),
    ['9.0.0']
  )
  assert.equal(readLocalCopy('../dati.json'), null)

  chat.title = 'Cambiata'
  saveConversation(chat)
  const result = importArchive(readLocalCopy(copies[0].name))
  assert.equal(result.ok, true)
  assert.equal(getConversation(chat.id)?.title, 'Da ritrovare')

  for (const version of ['9.1.0', '9.2.0', '9.10.0']) copyBeforeUpdate(version)
  assert.deepEqual(
    localCopies().flatMap((copy) => copy.version ?? []),
    ['9.10.0', '9.2.0', '9.1.0']
  )
})

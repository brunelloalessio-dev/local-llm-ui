// «Cancella tutto di questa chat»: the chat leaves the list, the bin and every copy kept on this computer.
import assert from 'node:assert/strict'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { test } from 'node:test'
import {
  createConversation,
  deleteConversation,
  eraseConversation,
  getConversation,
  getState,
  loadStore,
  saveConversation
} from '../src/main/store'
import { copiesFolder, dailyCopies, filePath } from '../src/main/storage/disk'
import { eraseFromCopies } from '../src/main/storage/eraseCopies'
import { copyBeforeUpdate } from '../src/main/storage/updateCopy'

loadStore()

test('an erased chat is gone from the list, the bin and the copies, and the other chats stay', () => {
  const kept = createConversation({ attiva: false })
  kept.messages = [{ id: 'k', role: 'user', content: 'resta' }]
  saveConversation(kept)
  const secret = createConversation({ attiva: false })
  secret.messages = [{ id: 's', role: 'user', content: 'parola-da-cancellare' }]
  saveConversation(secret)
  // Another one in the bin: it must go from there too.
  const binned = createConversation({ attiva: false })
  binned.messages = [{ id: 'b', role: 'user', content: 'nel cestino' }]
  saveConversation(binned)
  deleteConversation(binned.id)

  copyBeforeUpdate('8.0.0')
  assert.ok(dailyCopies().length > 0)
  const weekly = join(copiesFolder(), 'dati-2026-01-01.json')
  writeFileSync(weekly, readFileSync(filePath(), 'utf8'))

  for (const id of [secret.id, binned.id]) eraseConversation(id)
  const result = eraseFromCopies(secret.id)
  eraseFromCopies(binned.id)

  assert.equal(getConversation(secret.id), null)
  // A reply that ends after «Cancella tutto» must not write the chat back.
  saveConversation(secret)
  assert.equal(getConversation(secret.id), null)
  assert.equal(readFileSync(filePath(), 'utf8').includes('parola-da-cancellare'), false)
  assert.equal(getConversation(kept.id)?.id, kept.id)
  assert.equal(getState().trash?.some((item) => item.chat.id === binned.id) ?? false, false)
  assert.ok(result.cleaned >= 2, 'the copy before the update and the old daily one are cleaned')
  for (const name of ['prima-della-8.0.0.json', 'dati-2026-01-01.json']) {
    const text = readFileSync(join(copiesFolder(), name), 'utf8')
    assert.equal(text.includes('parola-da-cancellare'), false, name)
    assert.equal(text.includes('nel cestino'), false, name)
    assert.equal(text.includes('resta'), true, name)
  }
  assert.equal(readFileSync(filePath(), 'utf8').includes('parola-da-cancellare'), false)
  assert.equal(existsSync(`${weekly}.tmp`), false)
})

test('a copy that cannot be read is counted and left as it is', () => {
  const broken = join(copiesFolder(), 'dati-2026-01-02.json')
  writeFileSync(broken, '{"cifrato":"fioca-aes-256-gcm","v":2,"chiave":"x","nonce":"","tag":"","dati":""}')
  const before = readFileSync(broken, 'utf8')
  assert.ok(eraseFromCopies('whatever').skipped >= 1)
  assert.equal(readFileSync(broken, 'utf8'), before)
})

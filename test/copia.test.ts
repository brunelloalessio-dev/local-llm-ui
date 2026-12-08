// Checks restoring a backup copy: what is there now is saved first, long chats come back whole and
// what does not come back is counted.
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { test } from 'node:test'
import { app } from 'electron'
import { createConversation, esportaArchivio, getConversation, getState, importaArchivio, loadStore, saveConversation, updateSettings } from '../src/main/store'
import type { ArchivioFile, Conversation } from '../src/shared/types'

loadStore()

/** The folder of the backups, inside the temporary data. */
const cartella = () => join(app.getPath('userData'), 'backup')
/** Names of the files saved just before a restore, oldest first. */
const prime = () => readdirSync(cartella()).filter((nome) => nome.startsWith('prima-di-rimettere-')).sort()
/** A copy of the current archive with no chats. */
const vuota = (): ArchivioFile => ({ ...structuredClone(esportaArchivio()), conversations: [] })

/**
 * A saved chat.
 *
 * @param titolo Title, also the prefix of the message ids.
 * @param quanti How many messages.
 */
function chat(titolo: string, quanti = 1): Conversation {
  const nuova = getConversation(createConversation().id)!
  nuova.title = titolo
  for (let i = 0; i < quanti; i += 1) nuova.messages.push({ id: `${titolo}-${i}`, role: i % 2 ? 'assistant' : 'user', content: 'x' })
  saveConversation(nuova)
  return nuova
}

test('prima di rimettere una copia, quello di adesso resta in un file che si può rimettere', () => {
  chat('Scritta oggi')
  assert.deepEqual(importaArchivio(vuota()), { ok: true, scartate: 0, scadute: 0 })
  assert.equal(getState().conversations.length, 0)
  const salvata = JSON.parse(readFileSync(join(cartella(), prime().at(-1)!), 'utf8'))
  assert.equal(salvata.lume, 1)
  assert.ok(importaArchivio(salvata).ok)
  assert.ok(getState().conversations.some((item) => item.title === 'Scritta oggi'))
})

test('di quelle copie restano le ultime tre', async () => {
  for (let i = 0; i < 5; i += 1) {
    // The file names carry the time: a short wait keeps them apart.
    await new Promise((resolve) => setTimeout(resolve, 3))
    importaArchivio(vuota())
  }
  assert.equal(prime().length, 3)
})

test('una chat molto lunga torna intera', () => {
  chat('Lunga', 1200)
  const copia = structuredClone(esportaArchivio())
  assert.ok(importaArchivio(copia).ok)
  assert.equal(getState().conversations.find((item) => item.title === 'Lunga')?.messages.length, 1200)
})

test('quello che non torna viene contato', () => {
  updateSettings({ retentionDays: 30 })
  const copia = vuota()
  const vecchia = { ...chat('Vecchia'), updatedAt: Date.now() - 90 * 86_400_000 }
  copia.conversations = [structuredClone(vecchia), { id: 'rotta' } as Conversation]
  assert.deepEqual(importaArchivio(copia), { ok: true, scartate: 1, scadute: 1 })
})

test('un file che non è una copia non tocca niente', () => {
  const quante = prime().length
  assert.equal(importaArchivio({ altro: true }).ok, false)
  assert.equal(prime().length, quante)
})

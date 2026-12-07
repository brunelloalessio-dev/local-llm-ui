import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { test } from 'node:test'
import { app } from 'electron'
import { createConversation, esportaArchivio, getConversation, getState, importaArchivio, loadStore, saveConversation, updateSettings } from '../src/main/store'
import type { ArchivioFile, Conversation } from '../src/shared/types'

loadStore()

const cartella = () => join(app.getPath('userData'), 'backup')
const prime = () => readdirSync(cartella()).filter((nome) => nome.startsWith('prima-di-rimettere-')).sort()
const vuota = (): ArchivioFile => ({ ...structuredClone(esportaArchivio()), conversations: [] })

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

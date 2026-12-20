// Checks the encrypted format of the chats and the move on and off: a damaged file, a wrong key, the way
// there and back, a move that fails half way. Every file is in a temporary folder: never the real data.
import assert from 'node:assert/strict'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { after, test } from 'node:test'
import { app } from 'electron'
import { phraseFromSeed, seedFromPhrase, splitPhrase, wordsToCheck } from '../src/shared/recoveryPhrase'
import { RECOVERY_WORDS } from '../src/shared/recoveryWords'
import {
  keyFromSeed,
  looksSealed,
  openJson,
  seal,
  unseal,
  areSealedBytes,
  sealBytes,
  unsealBytes
} from '../src/main/storage/sealing'
import { getState, importArchive, loadStore, exportArchiveForCopy } from '../src/main/store'
import { turnOff, turnOn, usePhrase } from '../src/main/storage/encryptionSwitch'
import { isLocked, writeSeed } from '../src/main/storage/dataKey'
import { confirmPhrase, newPhrase } from '../src/main/encryption'
import { persist } from '../src/main/storage/disk'

const root = mkdtempSync(join(tmpdir(), 'lume-cifra-'))
for (const name of ['appData', 'home', 'documents'] as const) {
  mkdirSync(join(root, name))
  app.setPath(name, join(root, name))
}
delete process.env.LUME_DATI
after(() => rmSync(root, { recursive: true, force: true }))

/** Two fixed seeds: the tests must not depend on chance. */
const SEED = Uint8Array.from([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11])
const OTHER = Uint8Array.from([11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1])

/** A chat with one message, the smallest that the store keeps. */
function chat(id: string, text: string) {
  const at = Date.now()
  return {
    id,
    title: text,
    mode: 'chat',
    model: 'm',
    webSearch: false,
    createdAt: at,
    updatedAt: at,
    messages: [{ id: `${id}-1`, role: 'user', content: text }],
    transcript: [{ role: 'user', content: text }]
  }
}

/** A data folder with dati.json, a daily copy and a search index, all in clear. */
function dataFolder(): string {
  const folder = mkdtempSync(join(root, 'dati-'))
  app.setPath('userData', folder)
  const state = { settings: { retentionDays: 0 }, conversations: [chat('a', 'segreto di prova')], activeId: 'a' }
  writeFileSync(join(folder, 'dati.json'), JSON.stringify(state, null, 2))
  mkdirSync(join(folder, 'backup'))
  writeFileSync(join(folder, 'backup', 'dati-2026-01-01.json'), JSON.stringify(state))
  writeFileSync(join(folder, 'embeddings.json'), JSON.stringify({ a: { updatedAt: 1, vector: [0.1, 0.2] } }))
  writeFileSync(
    join(folder, 'document-embeddings.json'),
    JSON.stringify({ p: { stamp: '1:a', vectors: [[0.1, 0.2]] } })
  )
  return folder
}

/** The text of a file of the data folder. */
const text = (folder: string, ...path: string[]) => readFileSync(join(folder, ...path), 'utf8')

/** Ids and first messages of the chats in memory. */
const chats = () => getState().conversations.map((item) => `${item.id}:${item.messages[0]?.content}`)

test('the phrase goes to its seed and back, and catches a mistyped word', () => {
  const words = phraseFromSeed(SEED)
  assert.equal(words.length, 12)
  assert.deepEqual(seedFromPhrase(words), { ok: true, seed: SEED })
  // Case, accents, numbers and commas do not matter.
  const typed = words.map((word, at) => `${at + 1}. ${word.toUpperCase()},`).join(' ')
  assert.deepEqual(seedFromPhrase(splitPhrase(typed)), { ok: true, seed: SEED })
  assert.deepEqual(seedFromPhrase(words.slice(0, 11)), { ok: false, why: 'count' })
  assert.deepEqual(seedFromPhrase([...words.slice(0, 3), 'xyz', ...words.slice(4)]), { ok: false, why: 'word', at: 4 })
  // A word of the list in the wrong place is caught by the check word.
  for (let at = 0; at < 12; at += 1) {
    const changed = [...words]
    changed[at] = RECOVERY_WORDS[(RECOVERY_WORDS.indexOf(words[at]) + 1) % 256]
    assert.deepEqual(seedFromPhrase(changed), { ok: false, why: 'check' })
  }
  const [first, second] = wordsToCheck(() => 0.99)
  assert.ok(first >= 1 && first <= 6 && second >= 7 && second <= 12)
})

test('a sealed text opens only with its key, and never when damaged', () => {
  const key = keyFromSeed(SEED)
  const sealed = seal('{"ciao":1}', key)
  assert.ok(looksSealed(JSON.stringify(sealed)))
  assert.ok(!JSON.stringify(sealed).includes('ciao'))
  assert.deepEqual(unseal(sealed, key), { ok: true, text: '{"ciao":1}' })
  assert.deepEqual(unseal(sealed, null), { ok: false, why: 'nokey' })
  assert.deepEqual(unseal(sealed, keyFromSeed(OTHER)), { ok: false, why: 'otherkey' })
  const body = Buffer.from(sealed.dati, 'base64')
  body[0] ^= 1
  assert.deepEqual(unseal({ ...sealed, dati: body.toString('base64') }, key), { ok: false, why: 'broken' })
  assert.deepEqual(unseal({ ...sealed, tag: Buffer.alloc(16).toString('base64') }, key), { ok: false, why: 'broken' })
  assert.deepEqual(unseal({ ...sealed, nonce: 'AA==' }, key), { ok: false, why: 'broken' })
  assert.deepEqual(openJson('{"a":1}', null), { ok: true, value: { a: 1 } })
  assert.deepEqual(openJson('{"a":', key), { ok: false, why: 'broken' })
  // Two seals of the same text differ: the nonce is new each time.
  assert.notEqual(seal('x', key).dati + seal('x', key).nonce, sealed.dati + sealed.nonce)
})

test('on and off: every file is encrypted, read back the same, and comes back in clear', () => {
  const folder = dataFolder()
  loadStore()
  assert.equal(turnOn(SEED).ok, true)
  for (const file of [
    ['dati.json'],
    ['backup', 'dati-2026-01-01.json'],
    ['embeddings.json'],
    ['document-embeddings.json']
  ]) {
    assert.ok(looksSealed(text(folder, ...file)), file.join('/'))
    assert.ok(!text(folder, ...file).includes('segreto'), file.join('/'))
  }
  assert.ok(existsSync(join(folder, 'chiave.bin')))
  assert.ok(!existsSync(join(folder, 'dati.prima-della-cifratura.json')))
  // The key file holds the seed, not the phrase in words.
  assert.ok(!text(folder, 'chiave.bin').includes(phraseFromSeed(SEED)[0]))
  loadStore()
  assert.deepEqual(chats(), ['a:segreto di prova'])
  assert.equal(turnOn(SEED).ok, false, 'twice on is refused')
  assert.equal(turnOff().ok, true)
  assert.ok(!looksSealed(text(folder, 'dati.json')))
  assert.ok(text(folder, 'backup', 'dati-2026-01-01.json').includes('segreto'))
  assert.ok(!existsSync(join(folder, 'chiave.bin')))
  loadStore()
  assert.deepEqual(chats(), ['a:segreto di prova'])
})

test('with another key the chats stay locked and untouched until their phrase comes', () => {
  const folder = dataFolder()
  loadStore()
  assert.equal(turnOn(SEED).ok, true)
  const before = text(folder, 'dati.json')
  writeSeed(OTHER)
  loadStore()
  assert.equal(isLocked(), true)
  assert.deepEqual(chats(), [])
  persist()
  assert.equal(text(folder, 'dati.json'), before, 'a locked store never writes')
  assert.equal(usePhrase(phraseFromSeed(OTHER)).ok, false)
  assert.equal(isLocked(), true)
  assert.equal(usePhrase(phraseFromSeed(SEED)).ok, true)
  loadStore()
  assert.equal(isLocked(), false)
  assert.deepEqual(chats(), ['a:segreto di prova'])
})

test('a damaged encrypted dati.json falls back to the last good copy, encrypted too', () => {
  const folder = dataFolder()
  loadStore()
  assert.equal(turnOn(SEED).ok, true)
  const sealed = JSON.parse(text(folder, 'dati.json'))
  writeFileSync(join(folder, 'dati.json'), JSON.stringify({ ...sealed, dati: sealed.dati.slice(4) }))
  loadStore()
  assert.equal(isLocked(), false)
  assert.deepEqual(chats(), ['a:segreto di prova'])
})

test('a copy encrypted here is restored with the key, refused without it', () => {
  dataFolder()
  loadStore()
  assert.equal(turnOn(SEED).ok, true)
  const copy = exportArchiveForCopy()
  assert.ok(!JSON.stringify(copy).includes('segreto'))
  assert.equal(importArchive(copy).ok, true)
  assert.deepEqual(chats(), ['a:segreto di prova'])
  assert.equal(turnOff().ok, true)
  const refused = importArchive(copy)
  assert.equal(refused.ok, false)
  assert.match(!refused.ok ? refused.errore : '', /cifrata/)
  // On another computer: the phrase turns encryption on, and the copy comes back.
  dataFolder()
  loadStore()
  assert.equal(usePhrase(phraseFromSeed(SEED)).ok, true)
  assert.equal(importArchive(copy).ok, true)
})

test('a move that fails half way leaves everything in clear, as it was', () => {
  const folder = dataFolder()
  // A folder named like a copy cannot be read as a file: the move stops there.
  mkdirSync(join(folder, 'backup', 'dati-2026-01-02.json'))
  loadStore()
  const before = text(folder, 'dati.json')
  const result = turnOn(SEED)
  assert.equal(result.ok, false)
  assert.equal(text(folder, 'dati.json'), before)
  assert.ok(!looksSealed(text(folder, 'backup', 'dati-2026-01-01.json')))
  assert.ok(!looksSealed(text(folder, 'embeddings.json')))
  assert.ok(!looksSealed(text(folder, 'document-embeddings.json')))
  assert.ok(!existsSync(join(folder, 'chiave.bin')))
  assert.ok(!existsSync(join(folder, 'dati.prima-della-cifratura.json')))
  loadStore()
  assert.deepEqual(chats(), ['a:segreto di prova'])
})

test('the sheet turns encryption on only when the two words match', () => {
  dataFolder()
  loadStore()
  const phrase = newPhrase()
  assert.equal(confirmPhrase(['sbagliata', 'anche']).ok, false)
  const answers = phrase.check.map((place) => phrase.words[place - 1].toUpperCase()) as [string, string]
  assert.equal(confirmPhrase(answers).ok, true)
  assert.equal(confirmPhrase(answers).ok, false, 'the phrase is used once')
  assert.equal(turnOff().ok, true)
})

test('a recording encrypted as bytes opens only with its key, and whole', () => {
  const key = Buffer.alloc(32, 1)
  const clear = Buffer.from('RIFF and some sound')
  const sealed = sealBytes(clear, key)
  assert.equal(areSealedBytes(sealed), true)
  assert.equal(sealed.includes('some sound'), false)
  assert.deepEqual(unsealBytes(sealed, key), clear)
  assert.equal(unsealBytes(sealed, Buffer.alloc(32, 2)), null)
  assert.equal(unsealBytes(sealed.subarray(0, sealed.length - 1), key), null)
})

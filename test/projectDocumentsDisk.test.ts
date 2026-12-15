// The project documents on disk: one file per project, encrypted with the chats, gone with the project.
import assert from 'node:assert/strict'
import { randomBytes } from 'node:crypto'
import { createHash } from 'node:crypto'
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { test } from 'node:test'
import {
  documentIndex,
  documentListsOf,
  documentsFolder,
  dropDocumentsOfGoneProjects,
  projectDocuments,
  saveProjectDocuments
} from '../src/main/projectDocuments'
import { setLocked, useSeed } from '../src/main/storage/dataKey'
import { searchDocuments } from '../src/shared/projectDocuments'

/** The files in the documents folder. */
const files = () => readdirSync(documentsFolder()).filter((name) => name.endsWith('.json'))

test('documents are saved, listed without text, searched and dropped with their project', () => {
  const policy = { id: 'd1', name: 'Polizza.pdf', text: 'La franchigia per il furto è di 250 euro.', addedAt: 5 }
  saveProjectDocuments('casa', [policy])
  saveProjectDocuments('lavoro', [{ id: 'd2', name: 'Listino.xlsx', text: 'Prezzo 10', addedAt: 6 }])
  assert.equal(files().length, 2)
  assert.match(readFileSync(join(documentsFolder(), files()[0]), 'utf8'), /"documents"/)
  assert.deepEqual(documentListsOf(['casa', 'vuoto']), {
    casa: [{ id: 'd1', name: 'Polizza.pdf', chars: policy.text.length, addedAt: 5 }]
  })
  assert.equal(searchDocuments(documentIndex('casa'), 'franchigia')[0].name, 'Polizza.pdf')
  dropDocumentsOfGoneProjects(['casa'])
  assert.equal(files().length, 1)
  assert.deepEqual(projectDocuments('lavoro'), [])
  saveProjectDocuments('casa', [])
  assert.equal(files().length, 0)
})

test('with encryption on the text is not readable on disk', () => {
  useSeed(randomBytes(32))
  try {
    saveProjectDocuments('segreto', [{ id: 'd', name: 'Contratto.docx', text: 'canone-riservato', addedAt: 1 }])
    const raw = readFileSync(join(documentsFolder(), files()[0]), 'utf8')
    assert.doesNotMatch(raw, /canone-riservato|Contratto/)
  } finally {
    saveProjectDocuments('segreto', [])
    useSeed(null)
  }
})

test('with the chats locked nothing is deleted, and an unreadable file is set aside, not written over', () => {
  saveProjectDocuments('tenuto', [{ id: 'd', name: 'Polizza.pdf', text: 'testo', addedAt: 1 }])
  setLocked(true)
  try {
    dropDocumentsOfGoneProjects(['personale'])
  } finally {
    setLocked(false)
  }
  assert.equal(files().length, 1)
  saveProjectDocuments('tenuto', [])

  mkdirSync(documentsFolder(), { recursive: true })
  const name = `${createHash('sha256').update('rotto').digest('hex').slice(0, 32)}.json`
  writeFileSync(join(documentsFolder(), name), '{ non si apre')
  assert.deepEqual(projectDocuments('rotto'), [])
  saveProjectDocuments('rotto', [{ id: 'n', name: 'Nuovo.pdf', text: 'nuovo', addedAt: 2 }])
  const aside = readdirSync(documentsFolder()).filter((file) => file.startsWith(`${name}.broken-`))
  assert.equal(aside.length, 1)
  assert.equal(readFileSync(join(documentsFolder(), aside[0]), 'utf8'), '{ non si apre')
  saveProjectDocuments('rotto', [])
})

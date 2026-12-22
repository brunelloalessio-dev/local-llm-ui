// Photos of a sheet of paper taken with the phone: only their text goes into the project documents.
import assert from 'node:assert/strict'
import { beforeEach, test } from 'node:test'
import { addProjectPhotos } from '../src/main/projectPhotos'
import { projectDocuments, saveProjectDocuments } from '../src/main/projectDocuments'
import { setLocked } from '../src/main/storage/dataKey'
import { PROJECT_DOCUMENTS_MAX } from '../src/shared/limits'
import { photoDocumentName } from '../src/shared/projectDocuments'

const PROJECT = 'personale'
const PHOTO = 'data:image/jpeg;base64,AAAA'
/** A reader that finds these texts, one per photo. */
const reads =
  (...texts: string[]) =>
  async () =>
    texts

beforeEach(() => saveProjectDocuments(PROJECT, []))

test('the photos of one sheet become one document, a page each, named after its first words', async () => {
  const result = await addProjectPhotos(PROJECT, [PHOTO, PHOTO], reads('12\nBolletta della luce\nTotale 84 €', 'Retro'))
  assert.equal(result.ok, true)
  const [doc, ...others] = projectDocuments(PROJECT)
  assert.equal(others.length, 0)
  assert.match(doc.name, /^Bolletta della luce \(foto, .+\)$/)
  assert.match(doc.text, /^\[pagina 1\]\n12\nBolletta/)
  assert.match(doc.text, /\[pagina 2\]\nRetro/)
  assert.equal(result.name, doc.name)
})

test('a photo never takes the place of a document already there', async () => {
  await addProjectPhotos(PROJECT, [PHOTO], reads('Ricevuta affitto'))
  await addProjectPhotos(PROJECT, [PHOTO], reads('Ricevuta affitto\naltro mese'))
  const names = projectDocuments(PROJECT).map((doc) => doc.name)
  assert.equal(names.length, 2)
  assert.equal(new Set(names).size, 2)
})

test('nothing is stored without readable text, without a reader, or for a project that is not there', async () => {
  assert.equal((await addProjectPhotos(PROJECT, [PHOTO], reads('  '))).ok, false)
  // Windows: there is no reader, and the answer says so.
  const none = await addProjectPhotos(PROJECT, [PHOTO], async () => null)
  assert.equal(none.ok, false)
  assert.ok(none.errore)
  // On a Mac the reader is there and only failed: the answer does not send the person looking for one.
  assert.equal(/Mac/.test(none.errore ?? ''), process.platform !== 'darwin')
  assert.equal((await addProjectPhotos('inventato', [PHOTO], reads('Ciao a tutti'))).ok, false)
  assert.equal((await addProjectPhotos(PROJECT, 'no', reads('Ciao a tutti'))).ok, false)
  assert.equal((await addProjectPhotos(PROJECT, Array(7).fill(PHOTO), reads('Ciao a tutti'))).ok, false)
  assert.deepEqual(projectDocuments(PROJECT), [])
})

test('a full project, and chats waiting for their phrase, take nothing', async () => {
  const full = Array.from({ length: PROJECT_DOCUMENTS_MAX }, (_, i) => ({
    id: `d${i}`,
    name: `${i}.txt`,
    text: 'testo',
    addedAt: 1
  }))
  saveProjectDocuments(PROJECT, full)
  assert.equal((await addProjectPhotos(PROJECT, [PHOTO], reads('Ricevuta affitto'))).ok, false)
  assert.equal(projectDocuments(PROJECT).length, PROJECT_DOCUMENTS_MAX)
  setLocked(true)
  try {
    assert.equal((await addProjectPhotos(PROJECT, [PHOTO], reads('Ricevuta affitto'))).ok, false)
  } finally {
    setLocked(false)
  }
})

test('photos are read one request at a time', async () => {
  let open: (texts: string[]) => void = () => {}
  const first = addProjectPhotos(PROJECT, [PHOTO], () => new Promise((resolve) => (open = resolve)))
  const second = await addProjectPhotos(PROJECT, [PHOTO], reads('Ricevuta affitto'))
  assert.equal(second.ok, false)
  open(['Contratto di casa'])
  assert.equal((await first).ok, true)
  assert.equal(projectDocuments(PROJECT).length, 1)
})

test('the name is the first line with real words, cut, and the bare label without one', () => {
  assert.equal(photoDocumentName('--\n84,20\nBolletta', 'foto, 22/12/2026'), 'Bolletta (foto, 22/12/2026)')
  assert.equal(photoDocumentName('84,20', 'foto, 22/12/2026'), 'foto, 22/12/2026')
  assert.ok(photoDocumentName('parola '.repeat(40), 'foto').length < 80)
})

// The PDF tool (`main/reply/pdfCall.ts`) on real files, and where the click saves them (`main/pdfDecision.ts`).
import assert from 'node:assert/strict'
import { existsSync, linkSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { after, test } from 'node:test'
import { PDFDocument } from '@cantoo/pdf-lib'
import { decidePdf } from '../src/main/pdfDecision'
import type { SaveDialogs } from '../src/main/pdfSave'
import { everHadPdf, runPdfCall } from '../src/main/reply/pdfCall'
import { getConversation, saveConversation } from '../src/main/store'
import type { Conversation, UiMessage } from '../src/shared/types'

const folder = mkdtempSync(join(tmpdir(), 'fioca-pdf-'))
after(() => rmSync(folder, { recursive: true, force: true }))

/** Writes a PDF of `pages` pages and returns its attachment, as a message carries it. */
async function attach(name: string, pages: number) {
  const pdf = await PDFDocument.create()
  for (let number = 1; number <= pages; number += 1) pdf.addPage([100 + number, 300])
  const originalPath = join(folder, name)
  writeFileSync(originalPath, await pdf.save())
  return { nome: name, testo: 'testo', tagliato: false, originalPath }
}
/** A chat with two PDFs in its first message, and the answer being written. */
async function chat(id: string) {
  const documenti = [await attach('contratto.pdf', 3), await attach('allegato.pdf', 2)]
  const draft = { id: `${id}-a`, role: 'assistant', content: '' } as UiMessage
  const conversation = {
    id,
    title: 'PDF',
    updatedAt: 1,
    messages: [{ id: `${id}-u`, role: 'user', content: 'unisci', documenti }, draft],
    transcript: []
  } as unknown as Conversation
  return { conversation, draft }
}
const call = (args: object) => ({ function: { name: 'lavora_pdf', arguments: args } }) as never
const said = (conversation: Conversation) => String(conversation.transcript.at(-1)?.content)
/** Dialogs that answer at once with the given paths. */
const answering = (file: string | null, dir: string | null = null): SaveDialogs => ({
  file: async () => file,
  folder: async () => dir
})

test('the card names the attachments, never where they are on the disk', async () => {
  const context = await chat('p1')
  assert.equal(everHadPdf(context.conversation), true)
  await runPdfCall(call({ operazione: 'unisci' }), context)
  assert.equal(context.draft.pdf?.pages.length, 5)
  assert.deepEqual(
    context.draft.pdf?.sources.map((source) => [source.name, source.index]),
    [
      ['contratto.pdf', 0],
      ['allegato.pdf', 1]
    ]
  )
  assert.ok(!JSON.stringify(context.draft.pdf).includes(folder))
  assert.match(said(context.conversation), /non è ancora salvato/)
  // One card per answer.
  await runPdfCall(call({ operazione: 'estrai', pagine: '1' }), context)
  assert.match(said(context.conversation), /c’è già/)
  assert.equal(context.draft.pdf?.operation, 'unisci')
})

test('a file moved away, or none at all, is said to the model', async () => {
  const context = await chat('p2')
  rmSync(join(folder, 'allegato.pdf'))
  await runPdfCall(call({ operazione: 'estrai', file: ['allegato'], pagine: '1' }), context)
  assert.match(said(context.conversation), /non è tra i PDF/)
  assert.equal(context.draft.pdf, undefined)
  context.conversation.messages = []
  assert.equal(everHadPdf(context.conversation), false)
})

test('the click saves a new file with the pages as they are on the card', async () => {
  const context = await chat('p3')
  await runPdfCall(call({ operazione: 'unisci' }), context)
  saveConversation(context.conversation)
  const target = join(folder, 'unito.pdf')
  const pages = [context.draft.pdf!.pages[4], { ...context.draft.pdf!.pages[0], turn: 90 as const }]
  assert.deepEqual(await decidePdf('p3', 'p3-a', 'salva', { pages }, answering(target)), { ok: true })
  const saved = (await PDFDocument.load(readFileSync(target))).getPages()
  assert.deepEqual(
    saved.map((page) => [page.getWidth(), page.getRotation().angle]),
    [
      [102, 0],
      [101, 90]
    ]
  )
  const card = getConversation('p3')?.messages.at(-1)?.pdf
  assert.equal(card?.state, 'saved')
  assert.equal(card?.savedAs, 'unito.pdf')
})

test('the original cannot be written over, and closing the dialog leaves the card open', async () => {
  const context = await chat('p4')
  await runPdfCall(call({ operazione: 'estrai', file: 'contratto', pagine: '1' }), context)
  saveConversation(context.conversation)
  const original = join(folder, 'contratto.pdf')
  const before = readFileSync(original)
  const refused = await decidePdf('p4', 'p4-a', 'salva', {}, answering(original))
  assert.match(String(refused.errore), /originale/)
  assert.deepEqual(readFileSync(original), before)
  assert.deepEqual(await decidePdf('p4', 'p4-a', 'salva', {}, answering(null)), { ok: false, canceled: true })
  assert.equal(getConversation('p4')?.messages.at(-1)?.pdf?.state, 'proposed')
  // Pages that are not of these files never reach the disk.
  const wrong = await decidePdf('p4', 'p4-a', 'salva', { pages: [{ source: 7 }] }, answering(join(folder, 'x.pdf')))
  assert.equal(wrong.ok, false)
  assert.equal(existsSync(join(folder, 'x.pdf')), false)
})

test('dividing writes one file for each part, beside what is there already', async () => {
  const context = await chat('p5')
  await runPdfCall(call({ operazione: 'dividi', file: 'contratto' }), context)
  saveConversation(context.conversation)
  const out = mkdtempSync(join(folder, 'parti-'))
  writeFileSync(join(out, 'contratto-1.pdf'), 'già qui')
  assert.deepEqual(await decidePdf('p5', 'p5-a', 'salva', {}, answering(null, out)), { ok: true })
  assert.equal(readFileSync(join(out, 'contratto-1.pdf'), 'utf8'), 'già qui')
  assert.equal(readdirSync(out).length, 4)
})

test('the original is known by the file, not by how its name is written', async () => {
  const context = await chat('p6')
  await runPdfCall(call({ operazione: 'estrai', file: 'contratto', pagine: '1' }), context)
  saveConversation(context.conversation)
  const original = join(folder, 'contratto.pdf')
  const before = readFileSync(original)
  // A hard link is the same file under another name, on every disk; another case of the letters only on some.
  const twin = join(folder, 'gemello.pdf')
  linkSync(original, twin)
  const refused = await decidePdf('p6', 'p6-a', 'salva', {}, answering(twin))
  assert.match(String(refused.errore), /originale/)
  assert.deepEqual(readFileSync(original), before)
})

test('a name written without «.pdf» never lands on a file nobody was asked about', async () => {
  const context = await chat('p7')
  await runPdfCall(call({ operazione: 'estrai', file: 'contratto', pagine: '1' }), context)
  saveConversation(context.conversation)
  writeFileSync(join(folder, 'copia.pdf'), 'già qui')
  assert.equal((await decidePdf('p7', 'p7-a', 'salva', {}, answering(join(folder, 'copia')))).ok, true)
  assert.equal(readFileSync(join(folder, 'copia.pdf'), 'utf8'), 'già qui')
  assert.equal(getConversation('p7')?.messages.at(-1)?.pdf?.savedAs, 'copia (2).pdf')
})

/** A dot of one pixel, as PNG: it is both a photo and a signature here. */
const DOT =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPj/HwAEAQH/7yMK/gAAAABJRU5ErkJggg=='

test('photos of the chat become the pages of a PDF', async () => {
  const context = await chat('p8')
  Object.assign(context.conversation.messages[0], { documenti: undefined, images: [DOT, DOT] })
  assert.equal(everHadPdf(context.conversation), true)
  await runPdfCall(call({ operazione: 'unisci' }), context)
  assert.deepEqual(
    context.draft.pdf?.sources.map((source) => [source.name, source.photo, source.index, source.pages]),
    [
      ['foto 1', 1, 0, 1],
      ['foto 2', 2, 1, 1]
    ]
  )
  saveConversation(context.conversation)
  const target = join(folder, 'foto.pdf')
  assert.deepEqual(await decidePdf('p8', 'p8-a', 'salva', {}, answering(target)), { ok: true })
  assert.equal((await PDFDocument.load(readFileSync(target))).getPageCount(), 2)
})

test('the picture of the signature reaches the PDF and never the chat', async () => {
  const context = await chat('p9')
  await runPdfCall(call({ operazione: 'firma', file: 'contratto' }), context)
  assert.match(said(context.conversation), /firma/)
  saveConversation(context.conversation)
  const target = join(folder, 'firmato.pdf')
  const signature = { image: DOT, places: [{ place: 2, x: 0.5, y: 0.8, width: 0.3 }] }
  const wrong = { ...signature, places: [{ ...signature.places[0], place: 3 }] }
  assert.equal((await decidePdf('p9', 'p9-a', 'salva', { signature: wrong }, answering(target))).ok, false)
  assert.equal(existsSync(target), false)
  assert.deepEqual(await decidePdf('p9', 'p9-a', 'salva', { signature }, answering(target)), { ok: true })
  assert.ok(!JSON.stringify(getConversation('p9')).includes('base64'))
  const page = (await PDFDocument.load(readFileSync(target))).getPage(2)
  assert.match(String(page.node.Resources()), /\/XObject <<\s*\/\w/)
})

test('«foto_in_pdf» takes the photos alone, even with a PDF in the chat', async () => {
  const context = await chat('p10')
  Object.assign(context.conversation.messages[0], { images: [DOT] })
  await runPdfCall(call({ operazione: 'foto_in_pdf' }), context)
  assert.equal(context.draft.pdf?.operation, 'unisci')
  assert.deepEqual(
    context.draft.pdf?.sources.map((source) => source.name),
    ['foto 1']
  )
  const none = await chat('p11')
  await runPdfCall(call({ operazione: 'foto_in_pdf' }), none)
  assert.match(said(none.conversation), /nessuna foto/)
})

test('page numbers asked for photos alone make the PDF of all of them, with the numbers on', async () => {
  const context = await chat('p12')
  Object.assign(context.conversation.messages[0], { documenti: undefined, images: [DOT, DOT] })
  await runPdfCall(call({ operazione: 'numera', file: ['foto 1'], pagine: '1' }), context)
  assert.equal(context.draft.pdf?.operation, 'numera')
  assert.equal(context.draft.pdf?.pages.length, 2)
  // With a PDF in the chat it is the PDF that is numbered.
  const paper = await chat('p13')
  Object.assign(paper.conversation.messages[0], { images: [DOT] })
  await runPdfCall(call({ operazione: 'numera', file: ['contratto.pdf'] }), paper)
  assert.deepEqual(
    paper.draft.pdf?.sources.map((source) => source.name),
    ['contratto.pdf']
  )
})

test('an earlier photo the model names goes in the numbered PDF with the latest ones', async () => {
  const context = await chat('p14')
  const [first, answer] = context.conversation.messages
  Object.assign(first, { documenti: undefined, images: [DOT] })
  const later = { id: 'p14-v', role: 'user', content: 'numera', images: [DOT] } as UiMessage
  context.conversation.messages = [first, later, answer]
  await runPdfCall(call({ operazione: 'numera', file: ['Foto 1', 'foto 2'] }), context)
  assert.deepEqual(
    context.draft.pdf?.sources.map((source) => source.name),
    ['foto 1', 'foto 2']
  )
})

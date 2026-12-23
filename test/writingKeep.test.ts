// Saving a text written with Fioca, what the model reads of it, and its proposals (`main/writing.ts`).
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { keepThing, keptEntries, keptThing, renameKept } from '../src/main/kept'
import { proposeWriting, saveWriting, writingNote } from '../src/main/writing'
import { runRevisionCall } from '../src/main/reply/revisionCall'
import { readKept } from '../src/shared/kept'
import { REVISION_CHARS_MAX, WRITING_CHARS_MAX } from '../src/shared/limits'
import { openZip } from '../src/shared/office/zip'
import { writingDocx } from '../src/shared/office/writingDocx'
import type { Conversation, UiMessage } from '../src/shared/types'
import { asBackup, readBackup } from '../src/shared/backup'
import { writingOnMessageFrom } from '../src/shared/writing'
import { writingHtml } from '../src/shared/writingPrint'

const made = (text = '') => {
  const kept = keepThing({ kind: 'text', name: '', writing: { text } })
  assert.ok('id' in kept)
  return kept.id
}
const chat = (id: string) => ({ id, messages: [], transcript: [] }) as unknown as Conversation

test('a text is saved with its first line as a name, until somebody names it', () => {
  const id = made()
  assert.equal(keptEntries().find((entry) => entry.id === id)?.name, 'Testo senza titolo')
  assert.deepEqual(saveWriting({ id, text: '# Lettera\n\nCiao', rev: 0, by: 'a' }), {
    ok: true,
    rev: 1,
    name: 'Lettera'
  })
  renameKept(id, 'Per il condominio')
  assert.equal(saveWriting({ id, text: 'Altro', rev: 1, by: 'a' }).name, 'Per il condominio')
  // Two empty texts are two texts, and both come back from the disk.
  assert.notEqual(made(), made())
  assert.deepEqual(readKept(JSON.parse(JSON.stringify([keptThing(id)]))), [keptThing(id)])
  assert.deepEqual(readKept([{ id: 'x', name: 'x', kind: 'text', writing: { text: 3 } }]), [])
})

test('two screens on the same text do not wipe out each other’s words', () => {
  const id = made('uno')
  assert.equal(saveWriting({ id, text: 'uno due', rev: 0, by: 'a' }).ok, true)
  assert.deepEqual(saveWriting({ id, text: 'uno tre', rev: 0, by: 'b' }), { ok: false, elsewhere: true })
  assert.equal(keptThing(id)?.writing?.text, 'uno due')
  // The answer to a save got lost: the same editor goes on.
  assert.equal(saveWriting({ id, text: 'uno due quattro', rev: 0, by: 'a' }).ok, true)
  assert.equal(saveWriting({ id, text: 'x'.repeat(WRITING_CHARS_MAX + 1), rev: 2, by: 'a' }).ok, false)
  assert.equal(saveWriting({ id: 'gone', text: 'x', rev: 0, by: 'a' }).ok, false)
})

test('the model reads the text at the end of the message, whole only when it changed', () => {
  const conversation = chat('w1')
  const id = made('Vi scrivo per i rumori.')
  const first = writingNote(conversation, id)
  assert.match(first!.note, /<testo>\nVi scrivo per i rumori\.\n<\/testo>/)
  conversation.transcript.push({ role: 'user', content: `ciao${first!.note}` })
  assert.doesNotMatch(writingNote(conversation, id)!.note, /rumori/)
  saveWriting({ id, text: 'Vi scrivo per la luce.', rev: 0, by: 'a' })
  assert.match(writingNote(conversation, id)!.note, /la luce/)
  assert.equal(writingNote(conversation, 'gone'), null)
  assert.match(writingNote(conversation, made('x'.repeat(REVISION_CHARS_MAX + 1)))!.note, /troppo lungo/)
})

test('a proposal waits beside the text, and one not yet seen is not lost by a save', () => {
  const conversation = chat('w2')
  const id = made('Uno due tre.')
  writingNote(conversation, id)
  // Typed while the model was answering: the proposal is about what it had read.
  saveWriting({ id, text: 'Uno due tre. Mio.', rev: 0, by: 'a' })
  assert.deepEqual(proposeWriting(conversation, id, 'Uno due quattro.'), { id, name: 'Uno due tre. Mio.', changes: 1 })
  const writing = () => keptThing(id)!.writing!
  assert.equal(writing().text, 'Uno due tre. Mio.')
  assert.equal(writing().proposal?.base, 'Uno due tre.')
  saveWriting({ id, text: 'Uno due tre. Mio!', rev: 1, by: 'a', known: 'old' })
  assert.equal(writing().proposal?.revised, 'Uno due quattro.')
  saveWriting({ id, text: 'Uno due quattro.', rev: 2, by: 'a', known: writing().proposal?.id })
  assert.equal(writing().proposal, undefined)
  assert.equal(typeof proposeWriting(conversation, id, '  '), 'string')
})

test('the revision tool goes to the open text, and never writes in it', () => {
  const conversation = chat('w3')
  const id = made('Ciao Marco.')
  const draft = { id: 'a', role: 'assistant', content: '' } as UiMessage
  conversation.messages.push({ id: 'u', role: 'user', content: 'più formale', writing: { id, name: 'x' } }, draft)
  const call = { function: { name: 'proponi_revisione', arguments: { testo: 'Gentile Marco.' } } }
  runRevisionCall(call, { conversation, draft })
  assert.equal(draft.writing?.changes, 1)
  assert.equal(draft.revision, undefined)
  assert.equal(keptThing(id)?.writing?.text, 'Ciao Marco.')
  runRevisionCall(call, { conversation, draft })
  assert.match(conversation.transcript.at(-1)!.content, /C’è già/)
})

test('the card of a text survives a copy put back', () => {
  assert.deepEqual(writingOnMessageFrom({ id: 'a', name: 'Lettera', changes: 2, more: 1 }), {
    id: 'a',
    name: 'Lettera',
    changes: 2
  })
  assert.deepEqual(writingOnMessageFrom({ id: 'a', name: 'Lettera', changes: 'x' }), { id: 'a', name: 'Lettera' })
  assert.equal(writingOnMessageFrom({ id: 3 }), undefined)
  const saved = { id: 'm', role: 'assistant', content: 'x', writing: { id: 'a', name: 'Lettera', changes: 2 } }
  const chat = { id: 'c', title: 't', updatedAt: 1, createdAt: 1, messages: [saved], transcript: [] }
  const back = readBackup(asBackup({ settings: {}, conversations: [chat] }))
  assert.match(JSON.stringify(back), /"writing":\{"id":"a"/)
})

const TEXT = '# Titolo & <b>\n\nUn **forte** e *piano*.\n\n1. uno\n2. due\n\nPoi:\n\n- x\n\nE ancora:\n\n1. di nuovo'

test('the Word file has real titles and lists, each numbered list from one', async () => {
  const read = openZip(writingDocx(TEXT))
  const body = await read('word/document.xml')
  assert.match(body, /<w:pStyle w:val="Heading1"\/><\/w:pPr><w:r><w:t xml:space="preserve">Titolo &amp; &lt;b&gt;/)
  assert.match(body, /<w:rPr><w:b\/><\/w:rPr><w:t xml:space="preserve">forte/)
  assert.deepEqual(
    [...body.matchAll(/<w:numId w:val="(\d)"/g)].map((found) => found[1]),
    ['1', '1', '2', '3']
  )
  assert.equal((await read('word/numbering.xml')).match(/<w:startOverride w:val="1"/g)?.length, 3)
})

test('the printed page has titles and lists, and nothing in it runs', () => {
  const page = writingHtml(TEXT)
  assert.match(page, /<h1>Titolo &amp; &lt;b&gt;<\/h1>/)
  assert.match(page, /<ol><li>uno<\/li><li>due<\/li><\/ol><p>Poi:<\/p><ul><li>x<\/li><\/ul>/)
})

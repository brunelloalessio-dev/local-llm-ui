import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { test } from 'node:test'
import { sentKind } from '../src/shared/sentFile'

/** Bytes from letters, one for one. */
const bytes = (text: string) => new Uint8Array(Buffer.from(text, 'latin1'))

test('a file without a name is known from its bytes', () => {
  assert.deepEqual(sentKind(bytes('\xff\xd8\xff\xe0…')), { kind: 'photo', type: 'image/jpeg' })
  assert.deepEqual(sentKind(bytes('\x89PNG\r\n\x1a\n')), { kind: 'photo', type: 'image/png' })
  assert.deepEqual(sentKind(bytes('\0\0\0\x24ftypheic\0\0')), { kind: 'heic' })
  assert.deepEqual(sentKind(bytes('%PDF-1.7')), { kind: 'document', extension: 'pdf' })
  assert.deepEqual(sentKind(readFileSync(join(import.meta.dirname, 'fixtures', 'tone.opus'))), {
    kind: 'audio',
    extension: 'ogg'
  })
  assert.deepEqual(sentKind(bytes('\0\0\0\x1cftypM4A \0\0')), { kind: 'audio', extension: 'm4a' })
  // The brand of a video, with only a sound in it.
  assert.deepEqual(sentKind(bytes('\0\0\0\x18ftypmp42\0\0…hdlr\0\0\0\0\0\0\0\0soun')), {
    kind: 'audio',
    extension: 'm4a'
  })
  assert.deepEqual(sentKind(Buffer.from('caffè, latte, pane')), { kind: 'document', extension: 'txt' })
  assert.deepEqual(sentKind(bytes('RIFF\0\0\0\0WAVEfmt ')), { kind: 'audio', extension: 'wav' })
  assert.deepEqual(sentKind(bytes('ID3\x04')), { kind: 'audio', extension: 'mp3' })
  assert.deepEqual(sentKind(bytes('\xff\xfb\x90')), { kind: 'audio', extension: 'mp3' })
  assert.deepEqual(sentKind(bytes('\xff\xf1\x50')), { kind: 'audio', extension: 'aac' })
  assert.deepEqual(sentKind(bytes('PK\x03\x04…word/document.xml')), { kind: 'document', extension: 'docx' })
  assert.deepEqual(sentKind(bytes('PK\x03\x04…xl/workbook.xml')), { kind: 'document', extension: 'xlsx' })
  assert.deepEqual(sentKind(Buffer.from('Città, perché no?\n')), { kind: 'document', extension: 'txt' })
})

test('what Fioca does not read is refused, not guessed', () => {
  for (const [name, content] of [
    ['nothing', ''],
    ['a video of the iPhone', '\0\0\0\x14ftypqt  \0\0'],
    ['a video of WhatsApp', '\0\0\0\x18ftypmp42\0\0…h…hdlr\0\0\0\0\0\0\0\0vide'],
    ['an AVIF', '\0\0\0\x1cftypavif\0\0'],
    ['a text of Windows', '\xff\xfec\0i\0a\0o\0'],
    ['a plain zip', 'PK\x03\x04…foto.jpg'],
    ['a sound that is not one', 'RIFF\0\0\0\0AVI LIST'],
    ['a program', '\xcf\xfa\xed\xfe\x07\0\0\x01'],
    ['text with zeros', 'MZ\0\0ciao']
  ])
    assert.equal(sentKind(bytes(content)), null, name)
})

test('a text cut in the middle of a letter is still a text', () => {
  assert.deepEqual(sentKind(Buffer.from('a' + 'è'.repeat(64 * 1024))), { kind: 'document', extension: 'txt' })
})

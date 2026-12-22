import assert from 'node:assert/strict'
import { test } from 'node:test'
import { docxFromMarkdown } from '../src/shared/office/docxWrite'
import { crc32 } from '../src/shared/office/zipWrite'
import { officeText } from '../src/shared/office/officeText'

test('crc32 matches the known value', () => {
  assert.equal(crc32(new TextEncoder().encode('123456789')), 0xcbf43926)
})

test('a chat written as Word is read back by the Word reader', async () => {
  const bytes = docxFromMarkdown('# Titolo\n\nUna <riga> & il resto\n\n- uno\n- due\n\n```\ncodice\n```')
  const text = await officeText(bytes, 'docx')
  assert.match(text, /Titolo/)
  assert.match(text, /Una <riga> & il resto/)
  assert.match(text, /• uno/)
  assert.match(text, /codice/)
})

test('a Markdown table becomes a Word table that is read back row by row', async () => {
  const bytes = docxFromMarkdown('Prima\n\n| a | b |\n| --- | --- |\n| 1 | 2 |\n\nDopo')
  const text = await officeText(bytes, 'docx')
  assert.doesNotMatch(text, /---/)
  assert.match(text, /a/)
  assert.match(text, /2/)
  assert.match(text, /Dopo/)
})

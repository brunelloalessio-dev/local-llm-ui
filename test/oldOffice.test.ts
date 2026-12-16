// Checks the reading of old Word and Excel files (`main/oldOffice.ts`), in their own thread.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { utils, write } from 'xlsx'
import { oldOfficeText } from '../src/main/oldOffice'

test('an old Word file gives its text', async () => {
  const bytes = readFileSync(new URL('./fixtures/office/old.doc', import.meta.url))
  const text = await oldOfficeText(new Uint8Array(bytes), 'doc')
  assert.match(text, /Il premio annuo è di 480 euro\./)
  assert.match(text, /Seconda riga del vecchio Word\./)
})

test('an old Excel file gives its sheets, hidden ones last, merged cells repeated and notes kept', async () => {
  const book = utils.book_new()
  const shown = utils.aoa_to_sheet([
    ['Casa', 10],
    [null, 20]
  ])
  shown['!merges'] = [{ s: { r: 0, c: 0 }, e: { r: 1, c: 0 } }]
  shown.B2.c = [{ a: 'Anna', t: 'da pagare' }]
  shown.A1.c = [{ a: 'Anna', t: 'la casa al mare' }]
  utils.book_append_sheet(book, shown, 'Conti')
  utils.book_append_sheet(book, utils.aoa_to_sheet([['nascosto']]), 'Segreto')
  book.Workbook = {
    Sheets: [
      { name: 'Conti', Hidden: 0 },
      { name: 'Segreto', Hidden: 1 }
    ]
  }
  const bytes = write(book, { type: 'buffer', bookType: 'biff8' }) as Buffer
  const text = await oldOfficeText(new Uint8Array(bytes), 'xls')
  assert.match(text, /^Foglio «Conti»\nCasa\t10\nCasa\t20/)
  assert.match(text, /B2 \(Anna\): da pagare/)
  // The note of a merged area is said once, not once per cell of the area.
  assert.equal(text.split('la casa al mare').length, 2)
  assert.match(text, /Foglio nascosto «Segreto»\nnascosto$/)
})

test('a broken file or another format is refused, never hangs', async () => {
  await assert.rejects(oldOfficeText(new Uint8Array(Buffer.from('not a Word file at all')), 'doc'))
  await assert.rejects(oldOfficeText(new Uint8Array([1, 2, 3]), 'pdf'))
  await assert.rejects(oldOfficeText(new Uint8Array(), 'xls'))
})

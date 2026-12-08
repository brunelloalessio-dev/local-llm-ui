// Checks reading Word and Excel files (`shared/office`), with made-up documents.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { formatNumber, kindOfFormat } from '../src/shared/office/cellFormat'
import { officeText } from '../src/shared/office/officeText'
import { makeDocx, makeXlsx, makeZip } from './officeFiles'

/** A paragraph of a Word document with this text. */
const paragraph = (text: string) => `<w:p><w:r><w:t xml:space="preserve">${text}</w:t></w:r></w:p>`

test('reads paragraphs, lists and tables of a Word document, not what was deleted', async () => {
  const cell = (text: string) => `<w:tc>${paragraph(text)}</w:tc>`
  const docx = makeDocx(
    '<w:p><w:pPr><w:tabs><w:tab w:val="left" w:pos="100"/></w:tabs></w:pPr>' +
      '<w:r><w:t>Il faro &amp; la </w:t></w:r><w:r><w:t>nebbia</w:t></w:r>' +
      '<w:del><w:r><w:delText>cancellato</w:delText></w:r></w:del></w:p>' +
      '<w:p><w:pPr><w:numPr><w:numId w:val="1"/></w:numPr></w:pPr><w:r><w:t>olio</w:t><w:tab/><w:t>2</w:t></w:r></w:p>' +
      `<w:tbl><w:tr>${cell('Mese')}${cell('Spesa')}</w:tr><w:tr>${cell('Marzo')}${cell('12')}</w:tr></w:tbl>` +
      paragraph('Fine &#232; qui')
  )
  assert.equal(await officeText(docx, 'docx'), 'Il faro & la nebbia\n- olio\t2\nMese | Spesa\nMarzo | 12\nFine è qui')
})

test('reads the visible sheets of a workbook, with dates and percentages as written', async () => {
  const xlsx = makeXlsx(
    '<row r="1"><c r="A1" t="s"><v>0</v></c><c r="C1" t="s"><v>1</v></c></row>' +
      '<row r="2"><c r="A2" s="1"><v>46096</v></c><c r="B2" s="2"><v>0.22</v></c>' +
      '<c r="C2"><f>0.1+0.2</f><v>0.30000000000000004</v></c><c r="D2" t="b"><v>1</v></c><c r="E2" s="1"/></row>' +
      '<row r="3"><c r="B3" s="3"><v>0.354166666666667</v></c></row>',
    ['Quando', 'Quanto &lt; 1']
  )
  assert.equal(
    await officeText(xlsx, 'xlsx'),
    'Foglio «Spese»\nQuando\t\tQuanto < 1\n2026-03-15\t22%\t0.3\tVERO\n\t08:30\n\nFogli nascosti non letti: 1.'
  )
})

test('tells dates from numbers by their format', () => {
  assert.equal(kindOfFormat(164, '#,##0.00 "euro";[Red]-#,##0.00'), 'number')
  assert.equal(kindOfFormat(165, '[$-410]d mmmm yyyy'), 'date')
  assert.equal(kindOfFormat(46), 'duration')
  assert.equal(formatNumber('1.5', 'duration'), '36:00')
  assert.equal(formatNumber('44634.5', 'date', true), '2026-03-15 12:00')
  assert.equal(formatNumber('1e20', 'date'), '100000000000000000000')
})

test('a file made on purpose does not freeze the reading', async () => {
  const started = Date.now()
  for (const nasty of ['<'.repeat(200_000), '<!--'.repeat(100_000), '<a x="'.repeat(100_000)])
    await officeText(makeDocx(nasty), 'docx')
  const spaces = `<row><c t="inlineStr"><is><t>a${' '.repeat(200_000)}b</t></is></c></row>`
  await officeText(makeXlsx(spaces), 'xlsx')
  const long = '<row>' + '<c t="s"><v>0</v></c>'.repeat(5000) + '</row>'
  assert.ok((await officeText(makeXlsx(long, ['x'.repeat(30_000)]), 'xlsx')).length < 250_000)
  assert.ok(Date.now() - started < 5000)
})

test('keeps the seconds of a time', () => {
  assert.equal(formatNumber(String(95 / 86_400), 'date'), '00:01:35')
})

test('an empty document gives no text, a broken or different file an error', async () => {
  assert.equal(await officeText(makeDocx('<w:p/>'), 'docx'), '')
  assert.equal(await officeText(makeXlsx(''), 'xlsx'), '')
  await assert.rejects(officeText(Buffer.from('not a zip at all, but long enough to look'), 'docx'))
  await assert.rejects(officeText(makeZip({ 'other.txt': 'x' }), 'docx'))
  await assert.rejects(officeText(makeDocx(paragraph('x')), 'xlsx'))
})

// Checks reading Word and Excel files (`shared/office`), with made-up documents.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { formatNumber, kindOfFormat } from '../src/shared/office/cellFormat'
import { officeText } from '../src/shared/office/officeText'
import { makeDocx, makeXlsx, makeZip } from './officeFiles'
import { chartText } from '../src/shared/office/chart'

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

test('reads the sheets of a workbook, hidden ones last, with dates and percentages as written', async () => {
  const xlsx = makeXlsx(
    '<row r="1"><c r="A1" t="s"><v>0</v></c><c r="C1" t="s"><v>1</v></c></row>' +
      '<row r="2"><c r="A2" s="1"><v>46096</v></c><c r="B2" s="2"><v>0.22</v></c>' +
      '<c r="C2"><f>0.1+0.2</f><v>0.30000000000000004</v></c><c r="D2" t="b"><v>1</v></c><c r="E2" s="1"/></row>' +
      '<row r="3"><c r="B3" s="3"><v>0.354166666666667</v></c></row>',
    ['Quando', 'Quanto &lt; 1']
  )
  assert.equal(
    await officeText(xlsx, 'xlsx'),
    'Foglio «Spese»\nQuando\t\tQuanto < 1\n2026-03-15\t22%\t0.3\tVERO\n\t08:30\n\nFoglio nascosto «Segreto»\nnascosto'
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
  // Only the hidden sheet of the made-up workbook has something.
  assert.equal(await officeText(makeXlsx(''), 'xlsx'), 'Foglio nascosto «Segreto»\nnascosto')
  await assert.rejects(officeText(Buffer.from('not a zip at all, but long enough to look'), 'docx'))
  await assert.rejects(officeText(makeZip({ 'other.txt': 'x' }), 'docx'))
  await assert.rejects(officeText(makeDocx(paragraph('x')), 'xlsx'))
})

/** A chart as Word and Excel save it, with its title and one series of numbers by month. */
const chart =
  '<c:chartSpace><c:chart><c:title><c:tx><c:rich><a:p><a:r><a:t>Spese 2026</a:t></a:r></a:p></c:rich></c:tx></c:title>' +
  '<c:plotArea><c:barChart><c:ser><c:tx><c:strRef><c:strCache><c:pt idx="0"><c:v>Euro</c:v></c:pt></c:strCache></c:strRef></c:tx>' +
  '<c:cat><c:strRef><c:strCache><c:pt idx="0"><c:v>Gen</c:v></c:pt><c:pt idx="1"><c:v>Feb</c:v></c:pt></c:strCache></c:strRef></c:cat>' +
  '<c:val><c:numRef><c:numCache><c:pt idx="0"><c:v>120</c:v></c:pt><c:pt idx="1"><c:v>90</c:v></c:pt></c:numCache></c:numRef></c:val>' +
  '</c:ser></c:barChart></c:plotArea></c:chart></c:chartSpace>'

test('a chart is told by its title and its numbers', () => {
  assert.equal(chartText(chart), 'Grafico «Spese 2026»: Gen 120 · Feb 90')
  assert.equal(chartText('<c:chartSpace/>'), '')
})

test('a Word document brings its headers, notes, comments, text boxes and charts after the body', async () => {
  const body =
    '<w:p><w:commentRangeStart w:id="0"/><w:r><w:t>Il premio annuo</w:t></w:r><w:commentRangeEnd w:id="0"/>' +
    '<w:r><w:t xml:space="preserve"> è di 480 euro</w:t></w:r><w:r><w:footnoteReference w:id="1"/></w:r>' +
    '<w:r><w:t>.</w:t></w:r><w:r><w:endnoteReference w:id="1"/></w:r></w:p>' +
    '<w:p><w:r><w:t xml:space="preserve">Prima </w:t></w:r><w:r><mc:AlternateContent><mc:Choice><w:drawing>' +
    '<wps:txbx><w:txbxContent><w:p><w:r><w:t>Nel riquadro</w:t></w:r></w:p></w:txbxContent></wps:txbx>' +
    '</w:drawing></mc:Choice><mc:Fallback><w:pict><w:txbxContent><w:p><w:r><w:t>Nel riquadro</w:t></w:r></w:p>' +
    '</w:txbxContent></w:pict></mc:Fallback></mc:AlternateContent></w:r><w:r><w:t>dopo</w:t></w:r></w:p>'
  const docx = makeZip({
    'word/document.xml': `<w:document><w:body>${body}</w:body></w:document>`,
    'word/header1.xml': '<w:hdr><w:p><w:r><w:t>Polizza n. 1234</w:t></w:r></w:p></w:hdr>',
    'word/header2.xml': '<w:hdr><w:p><w:r><w:t>Polizza n. 1234</w:t></w:r></w:p></w:hdr>',
    'word/footer1.xml': '<w:ftr><w:p><w:r><w:t>Agenzia di Torino</w:t></w:r></w:p></w:ftr>',
    'word/footnotes.xml':
      '<w:footnotes><w:footnote w:type="separator" w:id="-1"><w:p><w:r><w:separator/></w:r></w:p></w:footnote>' +
      '<w:footnote w:id="1"><w:p><w:r><w:t>IVA esclusa.</w:t></w:r></w:p></w:footnote></w:footnotes>',
    'word/endnotes.xml':
      '<w:endnotes><w:endnote w:id="1"><w:p><w:r><w:t>Fonte: listino.</w:t></w:r></w:p></w:endnote></w:endnotes>',
    'word/comments.xml':
      '<w:comments><w:comment w:id="0" w:author="Mario Rossi"><w:p><w:r><w:t>controllare con l’agenzia</w:t></w:r></w:p></w:comment></w:comments>',
    'word/charts/chart1.xml': chart
  })
  assert.equal(
    await officeText(docx, 'docx'),
    [
      'Il premio annuo è di 480 euro[nota 1].[nota di chiusura 1]\nPrima dopo',
      '— Intestazione —\nPolizza n. 1234',
      '— Piè di pagina —\nAgenzia di Torino',
      '— Note —\n[nota 1] IVA esclusa.',
      '— Note di chiusura —\n[nota di chiusura 1] Fonte: listino.',
      '— Commenti —\nMario Rossi, su «Il premio annuo»: controllare con l’agenzia',
      '— Riquadri e grafici —\nNel riquadro\nGrafico «Spese 2026»: Gen 120 · Feb 90'
    ].join('\n\n')
  )
})

test('a workbook repeats merged cells, keeps the notes of the cells and names its charts', async () => {
  const xlsx = makeZip({
    'xl/workbook.xml': '<workbook><sheets><sheet name="Conti" sheetId="1" r:id="rId1"/></sheets></workbook>',
    'xl/_rels/workbook.xml.rels':
      '<Relationships><Relationship Id="rId1" Target="worksheets/sheet1.xml"/></Relationships>',
    'xl/worksheets/sheet1.xml':
      '<worksheet><sheetData>' +
      '<row r="1"><c r="A1" t="inlineStr"><is><t>Casa</t></is></c><c r="B1"><v>10</v></c></row>' +
      '<row r="2"><c r="A2"/><c r="B2"><v>20</v></c></row>' +
      '</sheetData><mergeCells count="1"><mergeCell ref="A1:A2"/></mergeCells></worksheet>',
    'xl/worksheets/_rels/sheet1.xml.rels':
      '<Relationships><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/comments" Target="../comments1.xml"/></Relationships>',
    'xl/comments1.xml':
      '<comments><authors><author>Anna</author></authors><commentList>' +
      '<comment ref="B2" authorId="0"><text><r><t>da pagare</t></r></text></comment></commentList></comments>',
    'xl/charts/chart1.xml': chart
  })
  assert.equal(
    await officeText(xlsx, 'xlsx'),
    'Foglio «Conti»\nCasa\t10\nCasa\t20\nCommenti del foglio:\nB2 (Anna): da pagare\n\n— Grafici —\nGrafico «Spese 2026»: Gen 120 · Feb 90'
  )
})

test('a document listing thousands of parts reads only the first ones, quickly', async () => {
  const files: Record<string, string> = { 'word/document.xml': '<w:document><w:body/></w:document>' }
  for (let index = 1; index <= 3000; index += 1) {
    files[`word/header${index}.xml`] = `<w:hdr><w:p><w:r><w:t>h${index}</w:t></w:r></w:p></w:hdr>`
    files[`word/charts/chart${index}.xml`] = chart
  }
  const started = Date.now()
  const text = await officeText(makeZip(files), 'docx')
  assert.ok(text.split('\n').length < 60)
  assert.ok(Date.now() - started < 5000)
})

// «Riempi un modello»: the fields of a real .docx made here, also cut in pieces by Word, the cells of a real .xlsx as they
// are seen, and the pairs the program makes.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { utils, write } from 'xlsx'
import { sheetRows } from '../src/main/sheetRows'
import { letterName, pairFields, planFrom, rowsWithHoles, valuesOf } from '../src/shared/fillTemplate'
import { filledDocx, filledText, filledTogether, openTemplate } from '../src/shared/office/docxFields'
import { shownCell } from '../src/shared/office/shownCell'
import { openZip } from '../src/shared/office/zip'
import { zipOf } from '../src/shared/office/zipWrite'

const NS =
  'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" ' +
  'xmlns:w14="http://schemas.microsoft.com/office/word/2010/wordml" ' +
  'xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"'
const bold = '<w:rPr><w:b/></w:rPr>'
const run = (text: string, look = '') => `<w:r>${look}<w:t xml:space="preserve">${text}</w:t></w:r>`

/** A Word file with a body, and a header when asked. */
function docx(body: string, header = ''): Uint8Array {
  const types = 'application/vnd.openxmlformats-officedocument.wordprocessingml'
  const head = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
  const rel = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships'
  const section = `<w:sectPr>${header ? '<w:headerReference w:type="default" r:id="rId9"/>' : ''}<w:pgSz w:w="11906" w:h="16838"/></w:sectPr>`
  return zipOf([
    [
      '[Content_Types].xml',
      `${head}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="${types}.document.main+xml"/>${header ? `<Override PartName="/word/header1.xml" ContentType="${types}.header+xml"/>` : ''}</Types>`
    ],
    [
      '_rels/.rels',
      `${head}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="${rel}/officeDocument" Target="word/document.xml"/></Relationships>`
    ],
    ['word/document.xml', `${head}<w:document ${NS}><w:body>${body}${section}</w:body></w:document>`],
    ...(header
      ? ([
          ['word/header1.xml', `${head}<w:hdr ${NS}><w:p>${header}</w:p></w:hdr>`],
          [
            'word/_rels/document.xml.rels',
            `${head}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId9" Type="${rel}/header" Target="header1.xml"/></Relationships>`
          ]
        ] as [string, string][])
      : [])
  ])
}

// «[Nome e cognome]» is cut in three by Word, half of it in bold; the amount is in a table.
const BODY =
  '<w:p w14:paraId="0A1B2C3D"><w:pPr><w:pStyle w:val="Title"/><w:jc w:val="center"/></w:pPr>' +
  run('Gentile [No') +
  '<w:proofErr w:type="spellStart"/>' +
  run('me e cogn', bold) +
  run('ome], ciao {{ Città }}.') +
  '</w:p>' +
  '<w:tbl><w:tr><w:tc><w:p>' +
  run('Quota: ') +
  run('[Quota]', bold) +
  '</w:p></w:tc></w:tr></w:tbl>' +
  '<w:p>' +
  run('Vedi nota [1], entro il [SCADENZA] o [Scadenza]. [A &amp; B]') +
  '</w:p>'

const document = async (file: Uint8Array) => openZip(file)('word/document.xml')

test('the fields are found also when Word cut them, each once, and a note number is not one', async () => {
  const template = await openTemplate(docx(BODY))
  assert.deepEqual(template.fields, ['Nome e cognome', 'Città', 'Quota', 'SCADENZA', 'A & B'])
  assert.equal(template.around, false)
  const headed = await openTemplate(docx(BODY, run('Socio n. [Tessera]')))
  assert.equal(headed.fields.at(-1), 'Tessera')
  assert.equal(headed.around, true)
})

test('the values take the place of the fields, and the rest of the file is as it was', async () => {
  const template = await openTemplate(docx(BODY, run('Socio n. [Tessera]')))
  const values = valuesOf(
    template.fields,
    [{ column: 0 }, { column: 1 }, { column: 2 }, { text: '31 gennaio' }, null, { column: 3 }],
    ['Anna <Verdi> & C.', 'Lodi', '1.250,00 €', '0042']
  )
  const file = filledDocx(template, values)
  const xml = await document(file)
  assert.ok(xml.includes('<w:t xml:space="preserve">Gentile Anna &lt;Verdi&gt; &amp; C.</w:t>'))
  assert.ok(xml.includes('<w:t xml:space="preserve">, ciao Lodi.</w:t>'))
  // The bold run and the table stay, the style of the paragraph too.
  assert.ok(xml.includes(`<w:r>${bold}<w:t xml:space="preserve">1.250,00 €</w:t></w:r>`))
  assert.ok(xml.includes('<w:tbl>') && xml.includes('<w:pStyle w:val="Title"/><w:jc w:val="center"/>'))
  assert.ok(xml.includes('Vedi nota [1], entro il 31 gennaio o 31 gennaio. [A &amp; B]'))
  assert.ok((await openZip(file)('word/header1.xml')).includes('Socio n. 0042'))
  assert.equal(
    filledText(template, values),
    'Gentile Anna <Verdi> & C., ciao Lodi.\nQuota: 1.250,00 €\nVedi nota [1], entro il 31 gennaio o 31 gennaio. [A & B]'
  )
})

test('a hole leaves the field written, and a new line in a cell is one in the letter', async () => {
  const template = await openTemplate(docx(`<w:p>${run('[Nome]: [Quota]')}</w:p>`))
  const values = valuesOf(template.fields, [{ column: 0 }, { column: 1 }], ['Via Roma 1\nLodi', ' '])
  const xml = await document(filledDocx(template, values))
  assert.ok(xml.includes('Via Roma 1</w:t><w:br/><w:t xml:space="preserve">Lodi: [Quota]</w:t>'))
})

test('a value that looks like a field is not filled again', async () => {
  const template = await openTemplate(docx(`<w:p>${run('[Nome] [Quota]')}</w:p>`))
  const values = valuesOf(template.fields, [{ column: 0 }, { column: 1 }], ['[Quota]', '5'])
  assert.equal(filledText(template, values), '[Quota] 5')
})

test('all the letters in one file start each on its page, with nothing twice that must be once', async () => {
  const body = `<w:p w14:paraId="0A1B2C3D"><w:pPr><w:pStyle w:val="Title"/><w:jc w:val="center"/></w:pPr><w:bookmarkStart w:id="0" w:name="inizio"/>${run('Per [Nome]')}<w:bookmarkEnd w:id="0"/></w:p>`
  const template = await openTemplate(docx(body))
  const rows = ['Anna', 'Luca', 'Irene'].map((name) => valuesOf(template.fields, [{ column: 0 }], [name]))
  const file = filledTogether(template, rows)
  const xml = await document(file)
  assert.equal(xml.match(/<w:pageBreakBefore\/>/g)?.length, 2)
  assert.ok(xml.includes('<w:pStyle w:val="Title"/><w:pageBreakBefore/><w:jc w:val="center"/>'))
  for (const only of ['bookmarkStart', 'w14:paraId', '<w:sectPr>']) assert.equal(xml.split(only).length, 2, only)
  assert.deepEqual(
    [...xml.matchAll(/Per (\w+)/g)].map(([, name]) => name),
    ['Anna', 'Luca', 'Irene']
  )
  // A template that begins with a table gets a small paragraph before it.
  const table = await openTemplate(docx(`<w:tbl><w:tr><w:tc><w:p>${run('[Nome]')}</w:p></w:tc></w:tr></w:tbl><w:p/>`))
  assert.match(
    await document(filledTogether(table, rows)),
    /<w:pageBreakBefore\/><w:spacing[^>]*\/><\/w:pPr><\/w:p><w:tbl>/
  )
})

test('the Mac opens the letters', { skip: process.platform !== 'darwin' }, async () => {
  const folder = mkdtempSync(join(tmpdir(), 'fioca-fill-'))
  try {
    const template = await openTemplate(docx(BODY))
    const rows = ['Anna', 'Luca'].map((name) =>
      valuesOf(template.fields, [{ column: 0 }, null, null, null, null], [name])
    )
    writeFileSync(join(folder, 'tutte.docx'), filledTogether(template, rows))
    const text = execFileSync('textutil', ['-convert', 'txt', '-stdout', join(folder, 'tutte.docx')], {
      encoding: 'utf8'
    })
    assert.ok(text.includes('Gentile Anna, ciao {{ Città }}.') && text.includes('Gentile Luca'))
  } finally {
    rmSync(folder, { recursive: true, force: true })
  }
})

test('dates and amounts come out as the sheet shows them', async () => {
  const sheet = utils.aoa_to_sheet(
    [['Socio'], ['Nome', 'Quota', 'Scadenza', 'Lunga', 'Tessera', 'Sconto', 'Pagato']].slice(1)
  )
  const cells = {
    A2: { t: 's', v: 'Anna Verdi' },
    B2: { t: 'n', v: 1234.5, z: '#,##0.00 "€"' },
    C2: { t: 'n', v: 46419, z: 'dd/mm/yyyy' },
    D2: { t: 'n', v: 46419, z: 'd mmmm yyyy' },
    E2: { t: 'n', v: 42, z: '00000' },
    F2: { t: 'n', v: 0.125, z: '0.0%' },
    G2: { t: 'b', v: true },
    // An empty row, then one with holes and a plain number.
    A4: { t: 's', v: 'Luca Neri' },
    B4: { t: 'n', v: 45.5 },
    C4: { t: 'n', v: 46419, z: 'm/d/yy' }
  }
  Object.assign(sheet, cells, { '!ref': 'A1:G4' })
  const file = new Uint8Array(
    write({ SheetNames: ['Soci'], Sheets: { Soci: sheet } }, { type: 'array', bookType: 'xlsx' })
  )
  const rows = await sheetRows(file, false, 'it')
  assert.deepEqual(rows, [
    { number: 1, cells: ['Nome', 'Quota', 'Scadenza', 'Lunga', 'Tessera', 'Sconto', 'Pagato'] },
    { number: 2, cells: ['Anna Verdi', '1.234,50 €', '01/02/2027', '1 febbraio 2027', '00042', '12,5%', 'VERO'] },
    { number: 4, cells: ['Luca Neri', '45,5', '01/02/2027', '', '', '', ''] }
  ])
  const english = await sheetRows(file, false, 'en')
  assert.equal(english[1].cells[1], '1,234.50 €')
})

test('a CSV is only text: zeros in front, commas and dates stay as written, also from an old Windows program', async () => {
  const words = 'Nome;Tessera;Quota;Data\r\n"Verdi; Anna";00042;1.250,00;03/04/2027\r\nNiccolò;7;5,50;\r\n'
  const wanted = [
    { number: 1, cells: ['Nome', 'Tessera', 'Quota', 'Data'] },
    { number: 2, cells: ['Verdi; Anna', '00042', '1.250,00', '03/04/2027'] },
    { number: 3, cells: ['Niccolò', '7', '5,50', ''] }
  ]
  assert.deepEqual(await sheetRows(new TextEncoder().encode(words), true, 'it'), wanted)
  assert.deepEqual(await sheetRows(Uint8Array.from([...words].map((sign) => sign.charCodeAt(0))), true, 'it'), wanted)
  await assert.rejects(sheetRows(new Uint8Array([0x50, 0x4b, 3, 4, 1, 2]), false, 'it'))
})

test('a format with words in it is still a number, and an English cell is left as it is', () => {
  assert.equal(shownCell({ t: 'n', v: 3, w: '3 mesi', z: '0" mesi"' }, 'it'), '3 mesi')
  assert.equal(shownCell({ t: 'n', v: 1234.5, w: '1234.5', z: 'General' }, 'en'), '1234.5')
  assert.equal(shownCell({ t: 's', v: '1.5', w: '1.5' }, 'it'), '1.5')
  assert.equal(shownCell(undefined, 'it'), '')
})

test('the program pairs what is alike, and leaves a tie to the person', () => {
  assert.deepEqual(pairFields(['Nome', 'Quota', 'Scadenza'], ['Nome e cognome', 'Quota 2027', 'Email']), [
    { column: 0 },
    { column: 1 },
    null
  ])
  assert.deepEqual(pairFields(['NOME', 'Cognome'], ['Cognome', 'Nome']), [{ column: 1 }, { column: 0 }])
  assert.deepEqual(pairFields(['Data'], ['Data nascita', 'Data iscrizione']), [null])
})

test('the rows with a hole are those of the columns used', () => {
  const empty = [[2], [0, 2, 5], [1]]
  assert.deepEqual(rowsWithHoles([{ column: 1 }, { text: 'x' }, null, { column: 0 }], empty), [0, 2, 5])
})

test('a letter is named after who it is for, with a name every computer takes', () => {
  assert.equal(letterName('Lettera', ['Cognome', 'Nome', 'Quota'], ['Verdi', 'Anna', '5'], 1), 'Lettera - Anna Verdi')
  assert.equal(
    letterName('Lettera', ['Tessera', 'Ragione sociale'], ['1', 'A/B: "C" S.r.l.'], 1),
    'Lettera - A B C S.r.l'
  )
  assert.equal(letterName('Lettera', ['Sigla'], ['CON'], 7), 'Lettera - 7')
  assert.equal(letterName('Lettera', ['Sigla'], [''], 8), 'Lettera - 8')
})

test('a plan of the wrong shape is refused', () => {
  assert.equal(planFrom({ sources: [null] }, 2), null)
  assert.deepEqual(planFrom({ sources: [{ column: -1 }, { text: 'x', column: 'a' }], skip: 1 }, 2), {
    sources: [null, { text: 'x' }],
    skip: false,
    together: false
  })
})

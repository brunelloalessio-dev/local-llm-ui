// A whole document translated (`shared/translate/*`, `shared/office/docxTranslate.ts`, `shared/pdfLayout.ts`).
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { docxFromMarkdown } from '../src/shared/office/docxWrite'
import { docxText } from '../src/shared/office/docx'
import { docxWithTexts, docxTexts } from '../src/shared/office/docxTranslate'
import { openZip } from '../src/shared/office/zip'
import { pdfMarkdown, type PlacedText } from '../src/shared/pdfLayout'
import { answerSchema, readAnswer, translationParts, whatChanged } from '../src/shared/translate/units'
import { makeZip } from './officeFiles'

const BODY =
  '<w:p><w:pPr><w:pStyle w:val="Titolo1"/></w:pPr><w:r><w:t>Contratto di affitto</w:t></w:r></w:p>' +
  '<w:p><w:r><w:t xml:space="preserve">Il canone è di </w:t></w:r><w:r><w:rPr><w:b/></w:rPr><w:t>1.250,00 euro</w:t></w:r><w:r><w:t> al mese.</w:t></w:r></w:p>' +
  '<w:tbl><w:tr><w:tc><w:p><w:r><w:t>Voce</w:t></w:r></w:p></w:tc><w:tc><w:p><w:r><w:t>42</w:t></w:r></w:p></w:tc></w:tr></w:tbl>' +
  '<w:p><w:r><w:t>Firma</w:t></w:r><w:r><w:tab/><w:t>Data &amp; luogo</w:t></w:r></w:p>'

test('a Word file keeps everything but its words', async () => {
  const image = 'finta immagine'
  const file = makeZip({
    'word/document.xml': `<w:document><w:body>${BODY}</w:body></w:document>`,
    'word/footer1.xml': '<w:ftr><w:p><w:r><w:t>Pagina</w:t></w:r></w:p></w:ftr>',
    'word/media/image1.png': image,
    'word/styles.xml': '<w:styles/>'
  })
  const texts = await docxTexts(file)
  // A figure alone has nothing to translate; a tab keeps its two sides apart.
  assert.deepEqual(texts, [
    'Contratto di affitto',
    'Il canone è di 1.250,00 euro al mese.',
    'Voce',
    'Firma',
    'Data & luogo',
    'Pagina'
  ])
  const made = await docxWithTexts(file, new Map(texts.map((text) => [text, `<${text}>`])))
  const read = openZip(made)
  const xml = await read('word/document.xml')
  assert.equal(
    docxText(xml),
    '<Contratto di affitto>\n<Il canone è di 1.250,00 euro al mese.>\n<Voce> | 42\n<Firma>\t<Data & luogo>'
  )
  assert.match(xml, /w:val="Titolo1"/)
  assert.equal(await read('word/footer1.xml').then(docxText), '<Pagina>')
  assert.equal(await read('word/media/image1.png'), image)
})

test('the parts hold every paragraph once, and the answer must have them all', () => {
  const texts = Array.from({ length: 60 }, (_, index) => `Paragrafo ${index} ${'parola '.repeat(20)}`.trim())
  const parts = translationParts(texts)
  assert.deepEqual(parts.flat(), texts)
  assert.ok(parts.length > 2 && parts.every((part) => part.join('').length < 4000))
  assert.deepEqual(answerSchema(2).required, ['1', '2'])
  assert.deepEqual(readAnswer('{"1":"One","2":" Two "}', 2), ['One', 'Two'])
  assert.deepEqual(readAnswer('{"1":"One"}', 2), ['One', null])
  assert.deepEqual(readAnswer('no', 1), [null])
})

test('numbers, dates and names that changed are told, ways of writing them are not', () => {
  const all = 'Il canone. La locazione dura quattro anni.'
  const why = (source: string, translated: string) => whatChanged(source, translated, all)
  assert.equal(why('Paga 1.250,00 euro il 3 marzo 2026', 'Pay 1,250.00 euros on March 3, 2026'), null)
  assert.equal(why('Paga 1.250,00 euro', 'Pay 1,520.00 euros'), 'numbers')
  assert.equal(why('Scade il 15/06/2027', 'It expires on 06/15/2027'), null)
  assert.equal(why('Scade il 15/06/2027', 'It expires on June 2027'), 'numbers')
  assert.equal(why('Il signor Bianchi firma', 'Mr White signs'), 'names')
  assert.equal(why('Il signor Bianchi firma', 'Mr Bianchi signs'), null)
  // «Locazione» is a word of the document, written large in a title.
  assert.equal(why('Contratto di Locazione', 'Lease agreement'), null)
  assert.equal(why('Ci vediamo di Lunedì', 'See you on Monday'), null)
  assert.equal(why('Lo ha concesso il Comune', 'The Municipality granted it'), null)
  assert.equal(why('Questa frase è rimasta com’era prima', 'Questa frase è rimasta com’era prima'), 'same')
  assert.equal(why('Qualcosa', ''), 'missing')
})

test('titles, lists, tables and paragraphs of a PDF come from where the words are', () => {
  let y = 800
  const row = (size: number, ...cells: [number, string][]): PlacedText[] => {
    y -= size * 1.4
    return cells.map(([x, text]) => ({ text, x, y, size, width: text.length * size * 0.5 }))
  }
  const page = [
    ...row(22, [50, 'Regolamento']),
    ...row(11, [50, 'Questa è la prima riga di un paragrafo che va a capo e conti-']),
    ...row(11, [50, 'nua nella seconda.']),
    ...((y -= 14), row(11, [50, '• Primo punto'])),
    ...row(11, [50, '• Secondo punto'])
  ]
  y -= 14
  page.push(...row(11, [50, 'Voce'], [250, 'Euro']), ...row(11, [50, 'Affitto'], [250, '600,00']))
  y -= 14
  page.push(...row(11, [50, 'Fine del testo.']), ...((y = 40), row(9, [290, '1'])))
  assert.equal(
    pdfMarkdown([page]),
    '# Regolamento\n\nQuesta è la prima riga di un paragrafo che va a capo e continua nella seconda.\n\n- Primo punto\n- Secondo punto\n\n| Voce | Euro |\n| --- | --- |\n| Affitto | 600,00 |\n\nFine del testo.'
  )
})

test('the columns of a table in a Word file say how wide they are', async () => {
  // Without it Pages made them as narrow as a letter.
  const xml = await openZip(docxFromMarkdown('| A | B |\n| --- | --- |\n| 1 | 2 |'))('word/document.xml')
  assert.equal(xml.match(/<w:gridCol w:w="4500"\/>/g)?.length, 2)
  assert.equal(xml.match(/<w:tcW w:w="4500" w:type="dxa"\/>/g)?.length, 4)
})

test('the numbers Word works out, the notes and the sides of a header stay where they are', async () => {
  const t = (text: string) => `<w:r><w:t>${text}</w:t></w:r>`
  const field = (value: string) =>
    `<w:r><w:fldChar w:fldCharType="begin"/></w:r><w:r><w:instrText> PAGE </w:instrText></w:r><w:r><w:fldChar w:fldCharType="separate"/></w:r>${t(value)}<w:r><w:fldChar w:fldCharType="end"/></w:r>`
  const file = makeZip({
    'word/document.xml': `<w:document><w:body><w:p>${t('Vedi la nota')}<w:r><w:footnoteReference w:id="2"/></w:r>${t(' e il resto.')}</w:p></w:body></w:document>`,
    'word/footer1.xml': `<w:ftr><w:p>${t('Pagina ')}${field('3')}${t(' di molte')}<w:r><w:ptab/></w:r>${t('Riservato')}</w:p></w:ftr>`
  })
  const texts = await docxTexts(file)
  assert.deepEqual(texts, ['Vedi la nota', 'e il resto.', 'Pagina', 'di molte', 'Riservato'])
  const read = openZip(await docxWithTexts(file, new Map(texts.map((text) => [text, text.toUpperCase()]))))
  assert.equal(docxText(await read('word/document.xml')), 'VEDI LA NOTA[nota 2] E IL RESTO.')
  const footer = await read('word/footer1.xml')
  assert.match(
    footer,
    /<w:t xml:space="preserve">PAGINA <\/w:t>.*<w:t>3<\/w:t>.*<w:t xml:space="preserve"> DI MOLTE<\/w:t>/
  )
})

test('text across the page after two columns is read after both', () => {
  const line = (y: number, ...cells: [number, string][]): PlacedText[] =>
    cells.map(([x, text]) => ({ text, x, y, size: 10, width: text.length * 5 }))
  const page = [
    ...Array.from({ length: 9 }, (_, n) =>
      line(
        700 - n * 12,
        [40, `sinistra ${n} con parole abbastanza lunghe`],
        [320, `destra ${n} con parole abbastanza lunghe`]
      )
    ).flat(),
    ...line(560, [40, 'Una riga che va da una parte all’altra della pagina, sotto le due colonne di prima.'])
  ]
  const text = pdfMarkdown([page])
  assert.ok(text.indexOf('sinistra 8') < text.indexOf('destra 0'))
  assert.ok(text.indexOf('destra 8') < text.indexOf('Una riga che va'))
})

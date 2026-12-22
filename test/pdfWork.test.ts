// Opens and writes real PDFs, made here (`main/pdfWork.ts`), then the same through the thread (`main/pdfRunner.ts`).
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { degrees, PDFDocument, PDFName, PDFNumber, PDFString } from '@cantoo/pdf-lib'
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs'
import { buildPdfs, inspectPdf } from '../src/main/pdfWork'
import { buildInThread, inspectInThread } from '../src/main/pdfRunner'
import type { PdfPage } from '../src/shared/pdfCard'

/** A PDF whose page `n` is `100 + n` points wide, so that a page is known by its width wherever it goes. */
async function sample(pages: number, base = 100): Promise<Uint8Array> {
  const pdf = await PDFDocument.create()
  for (let number = 1; number <= pages; number += 1) pdf.addPage([base + number, 500]).drawText(`Pagina ${number}`)
  return pdf.save()
}
/** A form with a text, a box and a menu. */
async function form(): Promise<Uint8Array> {
  const pdf = await PDFDocument.create()
  const page = pdf.addPage([400, 400])
  const fields = pdf.getForm()
  fields.createTextField('Nome').addToPage(page, { x: 10, y: 300, width: 200, height: 20 })
  fields.createCheckBox('Residente').addToPage(page, { x: 10, y: 250, width: 20, height: 20 })
  const menu = fields.createDropdown('Provincia')
  menu.addOptions(['Milano', 'Roma'])
  menu.addToPage(page, { x: 10, y: 200, width: 200, height: 20 })
  return pdf.save()
}
const page = (source: number, number: number, turn: PdfPage['turn'] = 0, part = 0): PdfPage => ({
  source,
  page: number,
  turn,
  part
})
/** Width and rotation of every page of a file. */
const read = async (bytes: Uint8Array) =>
  (await PDFDocument.load(bytes)).getPages().map((item) => [item.getWidth(), item.getRotation().angle])

test('says how many pages and which fields a PDF has', async () => {
  const plain = await inspectPdf(await sample(3))
  assert.deepEqual(plain, { pages: 3, fields: [], signed: false })
  const asked = await inspectPdf(await form())
  assert.deepEqual(asked.fields, [
    { name: 'Nome', kind: 'text', value: '' },
    { name: 'Residente', kind: 'check', value: '' },
    { name: 'Provincia', kind: 'choice', value: '', options: ['Milano', 'Roma'] }
  ])
})

test('joins the pages of two files in the order of the card, turned as asked', async () => {
  const [joined] = await buildPdfs([await sample(2), await sample(2, 200)], {
    pages: [page(1, 2), page(0, 1, 90), page(0, 1)]
  })
  assert.deepEqual(await read(joined), [
    [202, 0],
    [101, 90],
    [101, 0]
  ])
})

test('a page already turned is turned from where it is', async () => {
  const pdf = await PDFDocument.create()
  pdf.addPage([101, 500]).setRotation(degrees(270))
  const [turned] = await buildPdfs([await pdf.save()], { pages: [page(0, 1, 180)] })
  assert.deepEqual(await read(turned), [[101, 90]])
})

test('divides into one file for each part, leaving out the parts emptied on the card', async () => {
  const parts = await buildPdfs([await sample(3)], { pages: [page(0, 1, 0, 0), page(0, 3, 0, 2)] })
  assert.equal(parts.length, 2)
  assert.deepEqual(await read(parts[1]), [[103, 0]])
})

test('fills a form, and turning a page of it keeps the fields', async () => {
  const [done] = await buildPdfs([await form()], {
    pages: [page(0, 1)],
    fields: [
      { name: 'Nome', kind: 'text', value: 'Ada Lovelace' },
      { name: 'Residente', kind: 'check', value: 'on' },
      { name: 'Provincia', kind: 'choice', value: 'Roma', options: ['Milano', 'Roma'] }
    ]
  })
  const [turned] = await buildPdfs([done], { pages: [page(0, 1, 90)] })
  const { fields } = await inspectPdf(turned)
  assert.deepEqual(
    fields.map((field) => field.value),
    ['Ada Lovelace', 'on', 'Roma']
  )
})

test('a letter outside the font of the form is kept, not lost', async () => {
  const [done] = await buildPdfs([await form()], {
    pages: [page(0, 1)],
    fields: [{ name: 'Nome', kind: 'text', value: 'Łukasz 王' }]
  })
  assert.equal((await inspectPdf(done)).fields[0].value, 'Łukasz 王')
})

test('a PDF with a password, or that is not a PDF, says so', async () => {
  const pdf = await PDFDocument.create()
  pdf.addPage()
  pdf.encrypt({ userPassword: 'segreta', ownerPassword: 'segreta' })
  await assert.rejects(inspectPdf(await pdf.save()), /password/)
  await assert.rejects(inspectPdf(new TextEncoder().encode('ciao')), /unreadable/)
})

test('the thread does the same work, and gives back the same errors', async () => {
  assert.equal((await inspectInThread(await sample(4))).pages, 4)
  const [taken] = await buildInThread([await sample(4)], { pages: [page(0, 3)] })
  assert.deepEqual(await read(taken), [[103, 0]])
  await assert.rejects(inspectInThread(new Uint8Array([1, 2, 3])), /unreadable/)
})

test('a field nobody touched is not written again: a list keeps all its picks', async () => {
  const pdf = await PDFDocument.create()
  const place = { x: 10, y: 200, width: 200, height: 60 }
  const list = pdf.getForm().createOptionList('Lingue')
  list.addOptions(['Italiano', 'Inglese', 'Tedesco'])
  list.enableMultiselect()
  list.select(['Italiano', 'Tedesco'])
  list.addToPage(pdf.addPage([400, 400]), place)
  pdf
    .getForm()
    .createTextField('Nome')
    .addToPage(pdf.getPage(0), { ...place, y: 300 })
  const bytes = await pdf.save()
  const { fields } = await inspectPdf(bytes)
  const [made] = await buildPdfs([bytes], {
    pages: [page(0, 1)],
    fields: fields.map((field) => (field.name === 'Nome' ? { ...field, value: 'Ada' } : field))
  })
  const form = (await PDFDocument.load(made)).getForm()
  assert.equal(form.getTextField('Nome').getText(), 'Ada')
  assert.deepEqual(form.getOptionList('Lingue').getSelected(), ['Italiano', 'Tedesco'])
})

test('a field that cannot be read is left out, and the file still opens', async () => {
  const pdf = await PDFDocument.load(await form())
  const name = pdf.getForm().getTextField('Nome')
  name.acroField.dict.set(PDFName.of('Ff'), PDFNumber.of(1 << 25))
  name.acroField.dict.set(PDFName.of('RV'), PDFString.of('<p>Ada</p>'))
  const facts = await inspectPdf(await pdf.save({ updateFieldAppearances: false }))
  assert.equal(facts.pages, 1)
  assert.deepEqual(
    facts.fields.map((field) => field.name),
    ['Residente', 'Provincia']
  )
})

test('pages of a filled form that go into another file carry their values as plain text', async () => {
  const bytes = await form()
  const [filled] = await buildPdfs([bytes], {
    pages: [page(0, 1)],
    fields: [{ name: 'Nome', kind: 'text', value: 'Ada Lovelace' }]
  })
  const [joined] = await buildPdfs([filled, await sample(1)], { pages: [page(0, 1), page(1, 1)] })
  const pdf = await getDocument({ data: new Uint8Array(joined), verbosity: 0 }).promise
  const { items } = await (await pdf.getPage(1)).getTextContent()
  assert.match(items.map((item) => ('str' in item ? item.str : '')).join(' '), /Ada Lovelace/)
  assert.equal((await inspectPdf(joined)).fields.length, 0)
})

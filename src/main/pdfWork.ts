/**
 * Opens and writes PDFs with pdf-lib, for the PDF card. Runs in the thread of `pdfWorker.ts`: a broken or huge
 * file costs that thread, not the window. Nothing here touches the disk.
 */
import {
  degrees,
  PDFCheckBox,
  PDFDocument,
  PDFDropdown,
  PDFName,
  PDFBool,
  PDFOptionList,
  PDFRadioGroup,
  PDFSignature,
  PDFTextField,
  StandardFonts,
  type PDFField,
  type PDFFont,
  type PDFImage,
  type PDFPage
} from '@cantoo/pdf-lib'
import { PDF_FIELDS_MAX } from '../shared/limits'
import type { PdfMark } from '../shared/pdfMarks'
import { withMarks } from '../shared/pdfMarkWrite'
import { keepsForm, type PdfEdit, type PdfField, type PdfPage, type PdfTurn } from '../shared/pdfCard'
import {
  photoOnPage,
  pointInFile,
  seenSize,
  type NumberSpot,
  type PdfSignature,
  type PdfStamps
} from '../shared/pdfStamps'

/** What is known of a PDF before drawing the card. */
export type PdfFacts = { pages: number; fields: PdfField[]; signed: boolean }

/** What to write: the pages of the result, for a form its values, and what is drawn on top. */
export type PdfPlan = { pages: PdfPage[]; fields?: PdfEdit['fields'] } & PdfStamps

/** Page numbers: size of the text and distance from the edges, in points. */
const NUMBER_SIZE = 10
const NUMBER_EDGE = 28

/**
 * A photo as a PDF of one page.
 *
 * @param bytes - the photo
 * @returns the document, or null when it is not a JPEG or a PNG
 */
async function fromPhoto(bytes: Uint8Array): Promise<PDFDocument | null> {
  const jpeg = bytes[0] === 0xff && bytes[1] === 0xd8
  const png = bytes[0] === 0x89 && bytes[1] === 0x50
  if (!jpeg && !png) return null
  const pdf = await PDFDocument.create()
  const image = await (jpeg ? pdf.embedJpg(bytes) : pdf.embedPng(bytes))
  const { page, box } = photoOnPage(image.width, image.height)
  pdf.addPage([page.width, page.height]).drawImage(image, box)
  return pdf
}

/**
 * Opens a PDF, or a photo as a PDF of one page.
 *
 * @param bytes - the file
 * @returns the document
 * @throws «password» when it is locked, «unreadable» when it is not a PDF or is broken
 */
async function open(bytes: Uint8Array): Promise<PDFDocument> {
  let pdf: PDFDocument
  const photo = await fromPhoto(bytes).catch(() => {
    throw new Error('unreadable')
  })
  if (photo) return photo
  try {
    pdf = await PDFDocument.load(bytes, { ignoreEncryption: true, updateMetadata: false })
  } catch {
    throw new Error('unreadable')
  }
  // ! Read without its password a locked file gives pages of noise: better to stop.
  if (pdf.isEncrypted) throw new Error('password')
  if (!pdf.getPageCount()) throw new Error('unreadable')
  return pdf
}

/** A field of the form as the card shows it, or null for one it cannot fill (buttons, signatures). */
function describe(field: PDFField): PdfField | null {
  if (field.isReadOnly()) return null
  try {
    return readable(field)
  } catch {
    // A field with styled text only, or a broken one: it stays as it is, and the rest of the file is fine.
    return null
  }
}

/** The name, kind and value of a field. @throws when pdf-lib cannot read its value */
function readable(field: PDFField): PdfField | null {
  const name = field.getName()
  if (field instanceof PDFTextField) return { name, kind: 'text', value: field.getText() ?? '' }
  if (field instanceof PDFCheckBox) return { name, kind: 'check', value: field.isChecked() ? 'on' : '' }
  if (field instanceof PDFRadioGroup)
    return { name, kind: 'choice', value: field.getSelected() ?? '', options: field.getOptions() }
  if (field instanceof PDFDropdown || field instanceof PDFOptionList)
    return { name, kind: 'choice', value: field.getSelected()[0] ?? '', options: field.getOptions() }
  return null
}

/**
 * Pages, form fields and signature of a PDF.
 *
 * @param bytes - the file
 * @returns the facts
 * @throws «password» or «unreadable»
 */
export async function inspectPdf(bytes: Uint8Array): Promise<PdfFacts> {
  const pdf = await open(bytes)
  const all = pdf.getForm().getFields()
  return {
    pages: pdf.getPageCount(),
    fields: all
      .map(describe)
      .filter((field): field is PdfField => field !== null)
      .slice(0, PDF_FIELDS_MAX),
    signed: all.some((field) => field instanceof PDFSignature)
  }
}

/** Writes the values into the form. ! Only the changed ones: a list with more picks shows, and would keep, just one. */
function fill(pdf: PDFDocument, fields: PdfField[]): void {
  const form = pdf.getForm()
  for (const { name, value } of fields) {
    const field = form.getFieldMaybe(name)
    if (field && describe(field)?.value === value) continue
    if (field instanceof PDFTextField) {
      // ! A field may allow fewer letters than the value: the limit goes, the value stays whole.
      if ((field.getMaxLength() ?? Infinity) < value.length) field.removeMaxLength()
      field.setText(value || undefined)
    } else if (field instanceof PDFCheckBox) {
      if (value) field.check()
      else field.uncheck()
    } else if (field instanceof PDFRadioGroup || field instanceof PDFDropdown || field instanceof PDFOptionList) {
      if (value) field.select(value)
      else field.clear()
    }
  }
}

/**
 * Turns the form into plain text and drawings, before its pages go into another file.
 * ! A page copied elsewhere leaves its form behind: without this, what was written in the fields could vanish.
 */
function flatten(pdf: PDFDocument): void {
  try {
    if (pdf.getForm().getFields().length) pdf.getForm().flatten()
  } catch {
    // A field that cannot be drawn: the page goes on with the look saved in the file.
  }
}

/** The bytes of a document. A value its font cannot draw is left to the program that opens the file. */
async function bytesOf(pdf: PDFDocument): Promise<Uint8Array> {
  try {
    return await pdf.save()
  } catch {
    // ! pdf-lib draws the fields with Helvetica, which has no «Ł» or Chinese: the readers have their own fonts.
    pdf.getForm().acroForm.dict.set(PDFName.of('NeedAppearances'), PDFBool.True)
    return await pdf.save({ updateFieldAppearances: false })
  }
}

/** Turns a page to the right from where it is. */
const turn = (page: ReturnType<PDFDocument['getPage']>, by: number): void => {
  if (by) page.setRotation(degrees((((page.getRotation().angle + by) % 360) + 360) % 360))
}

/** How far a page is turned, as one of the four ways. */
const angleOf = (page: PDFPage): PdfTurn => (((page.getRotation().angle % 360) + 360) % 360) as PdfTurn

/** Draws the signature on a page, where it was dropped on the page as it is seen. */
function sign(page: PDFPage, image: PDFImage, at: PdfSignature['places'][number]): void {
  const [box, angle] = [page.getCropBox(), angleOf(page)]
  const seen = seenSize(box, angle)
  const width = at.width * seen.width
  const height = (width * image.height) / image.width
  // pdf-lib turns a picture around its bottom left corner.
  const corner = pointInFile(box, angle, { x: at.x * seen.width, y: at.y * seen.height + height })
  page.drawImage(image, { ...corner, width, height, rotate: degrees(angle) })
}

/** Writes a page number at the bottom of the page as it is seen. */
function number(page: PDFPage, font: PDFFont, options: { text: string; spot: NumberSpot }): void {
  const [box, angle] = [page.getCropBox(), angleOf(page)]
  const seen = seenSize(box, angle)
  const wide = font.widthOfTextAtSize(options.text, NUMBER_SIZE)
  const x = options.spot === 'center' ? (seen.width - wide) / 2 : seen.width - NUMBER_EDGE - wide
  const corner = pointInFile(box, angle, { x, y: seen.height - NUMBER_EDGE })
  page.drawText(options.text, { ...corner, size: NUMBER_SIZE, font, rotate: degrees(angle) })
}

/**
 * Draws signature and page numbers on a finished document.
 *
 * @param pdf - the document
 * @param stamps - what to draw
 * @param places - for each page of the document, its place on the card
 */
async function stamp(pdf: PDFDocument, stamps: PdfStamps, places: number[]): Promise<void> {
  const signed = stamps.signature?.places.filter((at) => places.includes(at.place)) ?? []
  if (stamps.signature && signed.length) {
    const image = await pdf.embedPng(stamps.signature.image)
    for (const at of signed) sign(pdf.getPage(places.indexOf(at.place)), image, at)
  }
  if (!stamps.numbers) return
  const font = await pdf.embedFont(StandardFonts.Helvetica)
  for (const [index, page] of pdf.getPages().entries())
    number(page, font, { text: String(index + 1), spot: stamps.numbers })
}

/**
 * Writes the result of a card.
 *
 * @param files - the PDFs of the card, in the order of its sources
 * @param plan - the pages, and the values of the form
 * @returns one file for each part that still has pages
 * @throws «password» or «unreadable»
 */
export async function buildPdfs(files: Uint8Array[], plan: PdfPlan): Promise<Uint8Array[]> {
  const sources = await Promise.all(files.map(open))
  const [first] = sources
  if (plan.fields) fill(first, plan.fields)
  const counts = sources.map((source) => source.getPageCount())
  if (keepsForm(plan.pages, counts)) {
    // The same pages in the same order: the file itself is changed, so its form, links and index stay.
    plan.pages.forEach((page, index) => turn(first.getPage(index), page.turn))
    await stamp(first, plan, [...plan.pages.keys()])
    return [await bytesOf(first)]
  }
  sources.forEach(flatten)
  const results: Uint8Array[] = []
  for (const part of [...new Set(plan.pages.map((page) => page.part))].sort((a, b) => a - b)) {
    const target = await PDFDocument.create()
    const places = [...plan.pages.keys()].filter((place) => plan.pages[place].part === part)
    for (const page of places.map((place) => plan.pages[place])) {
      const [copy] = await target.copyPages(sources[page.source], [page.page - 1])
      turn(copy, page.turn)
      target.addPage(copy)
    }
    await stamp(target, plan, places)
    results.push(await target.save())
  }
  return results
}

/**
 * A copy of a PDF with the marks put on it while reading.
 *
 * @param bytes - the file
 * @param marks - the marks
 * @returns the new file, and whether the old one was digitally signed
 * @throws «password» or «unreadable»
 */
export const markPdf = async (bytes: Uint8Array, marks: PdfMark[]) => withMarks(await open(bytes), marks)

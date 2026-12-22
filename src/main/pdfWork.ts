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
  type PDFField
} from '@cantoo/pdf-lib'
import { PDF_FIELDS_MAX } from '../shared/limits'
import { keepsForm, type PdfEdit, type PdfField, type PdfPage } from '../shared/pdfCard'

/** What is known of a PDF before drawing the card. */
export type PdfFacts = { pages: number; fields: PdfField[]; signed: boolean }

/** What to write: the pages of the result and, for a form, its values. */
export type PdfPlan = { pages: PdfPage[]; fields?: PdfEdit['fields'] }

/**
 * Opens a PDF.
 *
 * @param bytes - the file
 * @returns the document
 * @throws «password» when it is locked, «unreadable» when it is not a PDF or is broken
 */
async function open(bytes: Uint8Array): Promise<PDFDocument> {
  let pdf: PDFDocument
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
    return [await bytesOf(first)]
  }
  sources.forEach(flatten)
  const results: Uint8Array[] = []
  for (const part of [...new Set(plan.pages.map((page) => page.part))].sort((a, b) => a - b)) {
    const target = await PDFDocument.create()
    for (const page of plan.pages.filter((item) => item.part === part)) {
      const [copy] = await target.copyPages(sources[page.source], [page.page - 1])
      turn(copy, page.turn)
      target.addPage(copy)
    }
    results.push(await target.save())
  }
  return results
}

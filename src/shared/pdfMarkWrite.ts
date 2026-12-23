/**
 * Writes the marks of `pdfMarks.ts` in a PDF, as real annotations (`Highlight` and `Text`): Preview, Acrobat and the
 * browsers show them, and can take them off. On the computer it runs in the thread of `pdfWorker.ts`; on a phone, in
 * the page, on the file picked there.
 */
import { PDFDocument, PDFHexString, PDFSignature, PDFString, type PDFPage } from '@cantoo/pdf-lib'
import type { PdfTurn } from './pdfCard'
import { cornersInFile, MARK_INK, type PdfMark } from './pdfMarks'
import type { PageBox } from './pdfStamps'

/** Side of the little sheet that stands for a note, in points. */
const NOTE_SIDE = 16
/** The flag «goes on paper too». */
const PRINTED = 4

/** The part of the page that is seen: the crop box, never larger than the sheet, as pdf.js draws it. */
function seenBox(page: PDFPage): PageBox {
  const [crop, sheet] = [page.getCropBox(), page.getMediaBox()]
  const x = Math.max(crop.x, sheet.x)
  const y = Math.max(crop.y, sheet.y)
  const width = Math.min(crop.x + crop.width, sheet.x + sheet.width) - x
  const height = Math.min(crop.y + crop.height, sheet.y + sheet.height) - y
  return width > 0 && height > 0 ? { x, y, width, height } : sheet
}

/** The smallest upright box around some points of the file. */
function rectOf(points: number[]): [number, number, number, number] {
  const [xs, ys] = [0, 1].map((side) => points.filter((_, index) => index % 2 === side))
  return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)]
}

/** The colour laid over the words. ! Drawn here too: some readers show nothing without it. */
function paint(quads: number[][], ink: number[]): string {
  const shapes = quads.map(
    ([ax, ay, bx, by, cx, cy, dx, dy]) => `${ax} ${ay} m ${bx} ${by} l ${dx} ${dy} l ${cx} ${cy} l h f`
  )
  return ['/Tint gs', `${ink.join(' ')} rg`, ...shapes].join('\n')
}

/** Adds one annotation to a page, with its drawing. */
function annotate(page: PDFPage, rect: number[], drawing: string, fields: Record<string, unknown>): void {
  const { context } = page.doc
  const look = context.flateStream(drawing, {
    Type: 'XObject',
    Subtype: 'Form',
    BBox: rect,
    Resources: { ExtGState: { Tint: { BM: 'Multiply' } } }
  })
  const annotation = context.obj({
    Type: 'Annot',
    Rect: rect,
    F: PRINTED,
    P: page.ref,
    T: PDFHexString.fromText('Fioca'),
    AP: { N: context.register(look) },
    ...fields
  } as Parameters<typeof context.obj>[0])
  page.node.addAnnot(context.register(annotation))
}

/** The little sheet of a note, at the end of the last line marked and never out of the page. */
function noteDrawing([left, bottom, right, top]: number[], ink: number[]): string {
  const lines = [0.3, 0.5, 0.7].map((part) => {
    const y = bottom + (top - bottom) * part
    return `${left + 3.5} ${y} m ${right - 3.5} ${y} l S`
  })
  return [
    `${ink.join(' ')} rg 0.3 0.25 0.1 RG 0.8 w`,
    `${left + 1} ${bottom + 1} ${right - left - 2} ${top - bottom - 2} re B`,
    ...lines
  ].join('\n')
}

/** Writes one mark, and its note when it has one. */
function write(page: PDFPage, mark: PdfMark, now: PDFString): void {
  const box = seenBox(page)
  const angle = (((page.getRotation().angle % 360) + 360) % 360) as PdfTurn
  const quads = mark.boxes.map((part) => cornersInFile(box, angle, part))
  const ink = MARK_INK[mark.colour]
  annotate(page, rectOf(quads.flat()), paint(quads, ink), {
    Subtype: 'Highlight',
    QuadPoints: quads.flat(),
    C: ink,
    M: now
  })
  if (!mark.note) return
  // The top right corner of the last line, as it is read.
  const [, , x, y] = quads[quads.length - 1]
  const inside = (value: number, from: number, size: number) => Math.min(Math.max(value, from), from + size - NOTE_SIDE)
  const left = inside(x, box.x, box.width)
  const bottom = inside(y - NOTE_SIDE / 2, box.y, box.height)
  const rect = [left, bottom, left + NOTE_SIDE, bottom + NOTE_SIDE]
  annotate(page, rect, noteDrawing(rect, ink), {
    Subtype: 'Text',
    Name: 'Note',
    Contents: PDFHexString.fromText(mark.note),
    C: ink,
    M: now
  })
}

/** Whether a file carries a digital signature, which any change breaks. */
function isSigned(pdf: PDFDocument): boolean {
  try {
    return pdf
      .getForm()
      .getFields()
      .some((field) => field instanceof PDFSignature)
  } catch {
    return false
  }
}

/**
 * Writes the marks on an open PDF. A mark on a page the file does not have is left out.
 *
 * @param pdf - the open document, changed in place
 * @param marks - the marks
 * @returns the bytes of the new file, and whether the old one was digitally signed
 */
export async function withMarks(pdf: PDFDocument, marks: PdfMark[]): Promise<{ bytes: Uint8Array; signed: boolean }> {
  const signed = isSigned(pdf)
  const now = PDFString.fromDate(new Date())
  for (const mark of marks) if (mark.page <= pdf.getPageCount()) write(pdf.getPage(mark.page - 1), mark, now)
  // The fields of a form keep the look they have.
  return { bytes: await pdf.save({ updateFieldAppearances: false }), signed }
}

/**
 * The same, from the bytes of a file, for a phone.
 *
 * @param bytes - the PDF as it was picked
 * @param marks - the marks
 * @returns the bytes of the new file
 * @throws «password» when it is locked
 */
export async function markedCopy(bytes: Uint8Array, marks: PdfMark[]): Promise<Uint8Array> {
  const pdf = await PDFDocument.load(bytes, { ignoreEncryption: true, updateMetadata: false })
  if (pdf.isEncrypted) throw new Error('password')
  return (await withMarks(pdf, marks)).bytes
}

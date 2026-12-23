// The marks put on a PDF: joining the pieces of a selection, and the annotations of the copy, read back with pdf.js.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { degrees, PDFDocument } from '@cantoo/pdf-lib'
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs'
import { markPdf } from '../src/main/pdfWork'
import { markInThread } from '../src/main/pdfRunner'
import { joinLines, markHas, marksFrom, partsOfPage, type PdfMark } from '../src/shared/pdfMarks'
import { markedCopy } from '../src/shared/pdfMarkWrite'

const box = (x: number, y: number, width: number, height: number) => ({ x, y, width, height })

test('the pieces of a line become one box, and each line keeps its own', () => {
  // The browser gives the same word twice, and a line in many pieces.
  const pieces = [box(10, 10, 40, 12), box(10, 10, 40, 12), box(54, 11, 60, 12), box(10, 30, 30, 12)]
  assert.deepEqual(joinLines(pieces), [box(10, 10, 104, 13), box(10, 30, 30, 12)])
})

test('two columns on the same line stay two boxes', () => {
  assert.equal(joinLines([box(10, 10, 100, 12), box(200, 10, 100, 12)]).length, 2)
})

test('words written upwards are joined upwards', () => {
  const pieces = [box(10, 60, 12, 40), box(10, 10, 12, 46), box(30, 10, 12, 90)]
  assert.deepEqual(joinLines(pieces), [box(10, 10, 12, 90), box(30, 10, 12, 90)])
})

test('what sticks out of the page is cut, and what is outside is dropped', () => {
  const page = box(100, 100, 200, 400)
  const kept = partsOfPage([box(90, 200, 110, 40), box(0, 0, 50, 50)], page)
  assert.deepEqual(
    kept.map((part) => [part.x, part.y, part.width, Number(part.height.toFixed(6))]),
    [[0, 0.25, 0.5, 0.1]]
  )
})

test('a point is inside a mark only on one of its lines', () => {
  const mark: PdfMark = { page: 1, colour: 'pink', boxes: [box(0.1, 0.1, 0.5, 0.05), box(0.1, 0.2, 0.2, 0.05)] }
  assert.equal(markHas(mark, { x: 0.5, y: 0.12 }), true)
  assert.equal(markHas(mark, { x: 0.5, y: 0.22 }), false)
})

test('marks of the wrong shape are refused, and a long note is cut', () => {
  const good = { page: 2, colour: 'green', boxes: [box(0.1, 0.1, 0.2, 0.1)], note: ` ${'a'.repeat(5000)} ` }
  assert.equal(marksFrom([good])?.[0].note?.length, 2000)
  for (const bad of [
    [],
    {},
    [{ ...good, colour: 'red' }],
    [{ ...good, page: 0 }],
    [{ ...good, boxes: [] }],
    [{ ...good, boxes: [box(0.1, 0.1, 2, 0.1)] }],
    [{ ...good, boxes: [box(Number.NaN, 0.1, 0.1, 0.1)] }]
  ])
    assert.equal(marksFrom(bad), null)
})

/** One page of 400 by 600 with a line of text, turned, and cut so that its corner is not at zero. */
async function sheet(turn = 0): Promise<Uint8Array> {
  const pdf = await PDFDocument.create()
  const page = pdf.addPage([400, 600])
  page.setCropBox(20, 30, 360, 540)
  page.setRotation(degrees(turn))
  page.drawText('sei mesi', { x: 100, y: 300, size: 20 })
  return pdf.save()
}

/** The annotations of a page, as pdf.js reads them, with their rectangle on the page as it is seen, from 0 to 1. */
async function annotations(bytes: Uint8Array) {
  const pdf = await getDocument({ data: bytes.slice(), verbosity: 0 }).promise
  const page = await pdf.getPage(1)
  const view = page.getViewport({ scale: 1 })
  const all = await page.getAnnotations()
  return all.map((item) => {
    const [ax, ay] = view.convertToViewportPoint(item.rect[0], item.rect[1])
    const [bx, by] = view.convertToViewportPoint(item.rect[2], item.rect[3])
    return {
      kind: item.subtype as string,
      note: (item.contentsObj?.str ?? '') as string,
      x: Math.min(ax, bx) / view.width,
      y: Math.min(ay, by) / view.height,
      width: Math.abs(ax - bx) / view.width,
      height: Math.abs(ay - by) / view.height
    }
  })
}

for (const turn of [0, 90, 180, 270])
  test(`a mark is where it was put, on a page turned by ${turn}`, async () => {
    const place = box(0.2, 0.3, 0.4, 0.05)
    const { bytes, signed } = await markPdf(await sheet(turn), [
      { page: 1, colour: 'yellow', boxes: [place], note: 'Chiedere: è giusto?' }
    ])
    assert.equal(signed, false)
    const [mark, note] = await annotations(bytes)
    assert.equal(mark.kind, 'Highlight')
    for (const side of ['x', 'y', 'width', 'height'] as const)
      assert.ok(Math.abs(mark[side] - place[side]) < 0.001, `${side}: ${mark[side]}`)
    assert.equal(note.kind, 'Text')
    assert.equal(note.note, 'Chiedere: è giusto?')
    // The little sheet is at the end of the words, on the page.
    assert.ok(note.x > 0.5 && note.x + note.width <= 1.001 && Math.abs(note.y - 0.3) < 0.05)
  })

test('the original bytes do not change, and marking the copy again keeps the first marks', async () => {
  const original = await sheet()
  const before = Buffer.from(original).toString('base64')
  const mark: PdfMark = { page: 1, colour: 'green', boxes: [box(0.1, 0.1, 0.2, 0.03), box(0.1, 0.15, 0.1, 0.03)] }
  const once = await markInThread(original, [mark])
  assert.equal(Buffer.from(original).toString('base64'), before)
  const twice = await markedCopy(once.bytes, [mark, { ...mark, page: 9 }])
  assert.equal((await annotations(twice)).length, 2)
})

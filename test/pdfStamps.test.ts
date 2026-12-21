// The signature and the page numbers put on a PDF (`shared/pdfStamps.ts`, `main/pdfWork.ts`), read back by pdf.js.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { degrees, PDFDocument } from '@cantoo/pdf-lib'
import { getDocument, OPS } from 'pdfjs-dist/legacy/build/pdf.mjs'
import { buildPdfs } from '../src/main/pdfWork'
import type { PdfPage } from '../src/shared/pdfCard'
import { keptInside, smoothPath, stampsFrom } from '../src/shared/pdfStamps'

/** A black dot of one pixel, as PNG: stretched to the size asked, its box is what the tests measure. */
const DOT =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPj/HwAEAQH/7yMK/gAAAABJRU5ErkJggg=='
const page = (number: number, turn: PdfPage['turn'] = 0, part = 0): PdfPage => ({ source: 0, page: number, turn, part })

/** A PDF of empty pages 400 × 600, turned in the file itself, with a cut edge that does not start at zero. */
async function sample(pages: number, angle = 0): Promise<Uint8Array> {
  const pdf = await PDFDocument.create()
  for (let number = 0; number < pages; number += 1) {
    const added = pdf.addPage([440, 660])
    added.setCropBox(20, 30, 400, 600)
    added.setRotation(degrees(angle))
  }
  return pdf.save()
}

/** Where the images of a page are, as seen on screen: left, top, width and height in fractions of the page. */
async function seenImages(bytes: Uint8Array, number: number): Promise<number[][]> {
  const loading = getDocument({ data: bytes.slice(), verbosity: 0 })
  const pdf = await loading.promise
  const shown = await pdf.getPage(number)
  const view = shown.getViewport({ scale: 1 })
  const { fnArray, argsArray } = await shown.getOperatorList()
  const stack: number[][] = []
  let now = [1, 0, 0, 1, 0, 0]
  const times = (m: number[], n: number[]) => [
    m[0] * n[0] + m[2] * n[1],
    m[1] * n[0] + m[3] * n[1],
    m[0] * n[2] + m[2] * n[3],
    m[1] * n[2] + m[3] * n[3],
    m[0] * n[4] + m[2] * n[5] + m[4],
    m[1] * n[4] + m[3] * n[5] + m[5]
  ]
  const boxes: number[][] = []
  fnArray.forEach((code, index) => {
    if (code === OPS.save) stack.push(now)
    else if (code === OPS.restore) now = stack.pop() ?? now
    else if (code === OPS.transform) now = times(now, argsArray[index] as number[])
    else if (
      code === OPS.paintImageXObject ||
      code === OPS.paintInlineImageXObject ||
      code === OPS.paintImageMaskXObject
    ) {
      const corners = [
        [0, 0],
        [1, 1]
      ].map(([x, y]) => view.convertToViewportPoint(now[0] * x + now[2] * y + now[4], now[1] * x + now[3] * y + now[5]))
      const [xs, ys] = [0, 1].map((axis) => corners.map((corner) => corner[axis]).sort((a, b) => a - b))
      boxes.push([xs[0] / view.width, ys[0] / view.height, (xs[1] - xs[0]) / view.width, (ys[1] - ys[0]) / view.height])
    }
  })
  await loading.destroy()
  return boxes
}
/** The text of a page with where it is, in fractions of the page as seen. */
async function seenText(bytes: Uint8Array, number: number): Promise<[string, number, number][]> {
  const loading = getDocument({ data: bytes.slice(), verbosity: 0 })
  const pdf = await loading.promise
  const shown = await pdf.getPage(number)
  const view = shown.getViewport({ scale: 1 })
  const { items } = await shown.getTextContent()
  const found = items.flatMap((item): [string, number, number][] => {
    if (!('str' in item) || !item.str.trim()) return []
    const [x, y] = view.convertToViewportPoint(item.transform[4], item.transform[5])
    return [[item.str, x / view.width, y / view.height]]
  })
  await loading.destroy()
  return found
}
const near = (seen: number[], wanted: number[]) =>
  seen.forEach((value, index) => assert.ok(Math.abs(value - wanted[index]) < 0.002, `${seen} instead of ${wanted}`))

for (const angle of [0, 90, 180, 270])
  test(`the signature lands where it was dropped on a page turned by ${angle}`, async () => {
    const [made] = await buildPdfs([await sample(2, angle)], {
      pages: [page(1), page(2)],
      signature: { image: DOT, places: [{ place: 1, x: 0.6, y: 0.7, width: 0.2 }] }
    })
    assert.deepEqual(await seenImages(made, 1), [])
    const [box] = await seenImages(made, 2)
    // The dot is square: as tall as it is wide, whichever way the page is turned.
    const tall = angle % 180 ? (0.2 * 600) / 400 : (0.2 * 400) / 600
    near(box, [0.6, 0.7, 0.2, tall])
  })

test('a page turned on the card is signed as it is seen after the turn', async () => {
  const [made] = await buildPdfs([await sample(1)], {
    pages: [page(1, 90)],
    signature: { image: DOT, places: [{ place: 0, x: 0.1, y: 0.2, width: 0.1 }] }
  })
  near((await seenImages(made, 1))[0], [0.1, 0.2, 0.1, 0.15])
})

test('pages taken out and divided keep the signature on the right one', async () => {
  const [one, two] = await buildPdfs([await sample(3)], {
    pages: [page(3), page(1, 0, 1)],
    signature: { image: DOT, places: [{ place: 1, x: 0.5, y: 0.5, width: 0.1 }] }
  })
  assert.deepEqual(await seenImages(one, 1), [])
  assert.equal((await seenImages(two, 1)).length, 1)
})

test('page numbers go at the bottom, upright on a turned page, and start again in every file', async () => {
  const [made] = await buildPdfs([await sample(2, 90)], { pages: [page(1), page(2)], numbers: 'center' })
  const [[text, x, y]] = await seenText(made, 2)
  assert.equal(text, '2')
  assert.ok(Math.abs(x - 0.5) < 0.02 && y > 0.92 && y < 0.99, `${x} ${y}`)
  const parts = await buildPdfs([await sample(2)], { pages: [page(1), page(2, 0, 1)], numbers: 'right' })
  const [[again, right]] = await seenText(parts[1], 1)
  assert.equal(again, '1')
  assert.ok(right > 0.85)
})

test('a photo becomes a page of paper, lying down when the photo is wide', async () => {
  const photo = Uint8Array.from(Buffer.from(DOT.split(',')[1], 'base64'))
  const [made] = await buildPdfs([photo, await sample(1)], {
    pages: [page(1), { source: 1, page: 1, turn: 0, part: 0 }]
  })
  const pages = (await PDFDocument.load(made)).getPages()
  assert.deepEqual(
    pages.map((item) => Math.round(item.getHeight())),
    [842, 660]
  )
  // The whole photo, in the middle of the paper.
  const [[x, y, wide, tall]] = await seenImages(made, 1)
  assert.ok(Math.abs(x * 2 + wide - 1) < 0.01 && Math.abs(y * 2 + tall - 1) < 0.01 && wide > 0.8)
})

test('what the page sends is checked before anything is written', () => {
  const places = [{ place: 0, x: 0.1, y: 0.2, width: 0.3 }]
  assert.deepEqual(stampsFrom({ signature: { image: DOT, places }, numbers: 'right' }, 2), {
    signature: { image: DOT, places },
    numbers: 'right'
  })
  assert.deepEqual(stampsFrom({}, 2), {})
  assert.deepEqual(stampsFrom({ signature: { image: DOT, places: [] } }, 2), {})
  for (const wrong of [
    { signature: { image: 'data:image/svg+xml;base64,AAAA', places } },
    { signature: { image: DOT, places: [{ ...places[0], place: 2 }] } },
    { signature: { image: DOT, places: [{ ...places[0], x: 1.2 }] } },
    { signature: { image: DOT, places: [{ ...places[0], width: Number.NaN }] } },
    { numbers: 'left' }
  ])
    assert.equal(stampsFrom(wrong, 2), null, JSON.stringify(wrong).slice(0, 90))
})

test('a signature dragged or stretched never leaves the page', () => {
  const at = { x: 0.5, y: 0.5, width: 0.2 }
  // `tall`: how tall the signature is for every unit of its width, in parts of the page.
  assert.deepEqual(keptInside({ ...at, x: 0.95, y: -0.3 }, 0.5), { x: 0.8, y: 0, width: 0.2 })
  assert.deepEqual(keptInside({ ...at, y: 0.99 }, 0.5), { x: 0.5, y: 0.9, width: 0.2 })
  // Too wide or too tall: it becomes as big as the page allows. Too small: it can still be taken with a finger.
  assert.deepEqual(keptInside({ x: 0, y: 0, width: 3 }, 0.5), { x: 0, y: 0, width: 1 })
  assert.deepEqual(keptInside({ x: 0, y: 0, width: 1 }, 2), { x: 0, y: 0, width: 0.5 })
  assert.equal(keptInside({ ...at, width: 0 }, 0.5).width, 0.05)
})

test('the lines of a drawing become smooth, and a tap leaves a dot', () => {
  assert.equal(smoothPath([[3, 4]]), 'M3 4L3.01 4')
  assert.equal(
    smoothPath([
      [0, 0],
      [10, 0],
      [10, 10]
    ]),
    'M0 0Q10 0 10 5L10 10'
  )
  assert.equal(smoothPath([]), '')
})

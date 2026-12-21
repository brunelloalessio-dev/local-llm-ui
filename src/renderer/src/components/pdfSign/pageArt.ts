// The pages of a PDF card drawn on a canvas: from a PDF, or from a photo that will become a page.
import { useEffect, useState, type RefObject } from 'react'
import type { PDFDocumentProxy } from 'pdfjs-dist'
import type { PdfPage } from '../../../../shared/pdfCard'
import { photoOnPage } from '../../../../shared/pdfStamps'

/** What a page is drawn from: an open PDF, or the data URL of a photo. */
export type PageArt = PDFDocumentProxy | string

/** Size in pixels of a drawn page. */
export type PageSize = { width: number; height: number }

/** Draws a page of a PDF. @returns the size, and what stops the drawing */
async function drawPdf(file: PDFDocumentProxy, page: PdfPage, target: { canvas: HTMLCanvasElement; side: number }) {
  const loaded = await file.getPage(page.page)
  const rotation = (loaded.rotate + page.turn) % 360
  const natural = loaded.getViewport({ scale: 1, rotation })
  const viewport = loaded.getViewport({ scale: target.side / Math.max(natural.width, natural.height), rotation })
  return { size: viewport as PageSize, draw: () => startPdf(loaded, viewport, target.canvas) }
}

/** Starts pdf.js on a canvas already of the right size. @returns what stops it */
function startPdf(
  loaded: Awaited<ReturnType<PDFDocumentProxy['getPage']>>,
  viewport: ReturnType<typeof loaded.getViewport>,
  canvas: HTMLCanvasElement
): () => void {
  const context = canvas.getContext('2d')
  if (!context) return () => undefined
  const render = loaded.render({ canvas, canvasContext: context, viewport })
  // A page turned again before it was drawn cancels it: not an error.
  render.promise.catch(() => undefined)
  return () => render.cancel()
}

/** Draws a photo on its sheet of paper, as `main/pdfWork.ts` will write it. */
async function drawPhoto(src: string, page: PdfPage, target: { canvas: HTMLCanvasElement; side: number }) {
  const image = new Image()
  image.src = src
  await image.decode()
  const sheet = photoOnPage(image.naturalWidth, image.naturalHeight)
  const scale = target.side / Math.max(sheet.page.width, sheet.page.height)
  const flat = { width: sheet.page.width * scale, height: sheet.page.height * scale }
  const size = page.turn % 180 ? { width: flat.height, height: flat.width } : flat
  const draw = () => {
    const context = target.canvas.getContext('2d')
    if (!context) return () => undefined
    context.fillStyle = 'white'
    context.fillRect(0, 0, size.width, size.height)
    context.translate(size.width / 2, size.height / 2)
    context.rotate((page.turn * Math.PI) / 180)
    context.scale(scale, scale)
    const { x, y, width, height } = sheet.box
    context.drawImage(image, x - sheet.page.width / 2, y - sheet.page.height / 2, width, height)
    return () => undefined
  }
  return { size, draw }
}

/**
 * Draws a page of the card on a canvas, turned as it will be saved, again whenever it changes.
 *
 * @param canvas - where
 * @param art - what it is drawn from; null draws nothing, and so waits
 * @param page - which page, and how it is turned
 * @param side - longest side in pixels
 * @returns the size of the page once drawn
 */
export function usePageDrawing(
  canvas: RefObject<HTMLCanvasElement | null>,
  art: PageArt | null,
  page: PdfPage,
  side: number
): PageSize | null {
  const [size, setSize] = useState<PageSize | null>(null)
  const { source, page: number, turn, part } = page
  useEffect(() => {
    const target = canvas.current
    if (!art || !target) return
    let stop: (() => void) | null = null
    let gone = false
    const what = { source, page: number, turn, part }
    const where = { canvas: target, side }
    void (typeof art === 'string' ? drawPhoto(art, what, where) : drawPdf(art, what, where))
      .then((ready) => {
        if (gone) return
        target.width = ready.size.width
        target.height = ready.size.height
        setSize({ width: ready.size.width, height: ready.size.height })
        stop = ready.draw()
      })
      .catch(() => undefined)
    return () => {
      gone = true
      stop?.()
    }
  }, [canvas, art, source, number, turn, part, side])
  return size
}

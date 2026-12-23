import { useEffect, type RefObject } from 'react'
import type { PDFDocumentProxy } from 'pdfjs-dist'

/** Longest side a page is drawn at: sharp enough to zoom in. */
const PAGE_SIDE = 2200

/**
 * Draws a page of a PDF.
 *
 * @param pdf - the document, null while it opens
 * @param page - the page to draw
 * @param canvas - where
 */
export function usePdfDrawing(
  pdf: PDFDocumentProxy | null,
  page: number,
  canvas: RefObject<HTMLCanvasElement | null>
): void {
  useEffect(() => {
    if (!pdf) return
    let task: { cancel: () => void } | null = null
    let gone = false
    void pdf.getPage(page).then((current) => {
      const target = canvas.current
      if (gone || !target) return
      const natural = current.getViewport({ scale: 1 })
      const viewport = current.getViewport({ scale: PAGE_SIDE / Math.max(natural.width, natural.height) })
      target.width = viewport.width
      target.height = viewport.height
      const context = target.getContext('2d')
      if (!context) return
      const render = current.render({ canvas: target, canvasContext: context, viewport })
      task = render
      // A page turned before it was drawn cancels it: not an error.
      render.promise.catch(() => undefined)
    })
    return () => {
      gone = true
      task?.cancel()
    }
  }, [pdf, page, canvas])
}

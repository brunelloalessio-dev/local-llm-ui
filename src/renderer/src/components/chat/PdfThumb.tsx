import { useEffect, useRef, useState } from 'react'
import type { PDFDocumentProxy } from 'pdfjs-dist'
import type { CardPage } from './usePdfCard'

/** Longest side a small page is drawn at: sharp at the size of the card on a double-density screen. */
const THUMB_SIDE = 320

/**
 * A small page of a PDF, turned as it will be saved. It is drawn only once it scrolls into view: a card may
 * hold hundreds of pages.
 *
 * @param props.file the open file
 * @param props.page the page and how it is turned
 * @returns the picture of the page
 */
export function PdfThumb({ file, page }: { file: PDFDocumentProxy; page: CardPage }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const [seen, setSeen] = useState(false)

  useEffect(() => {
    const target = canvas.current
    if (!target) return
    const observer = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting)) setSeen(true)
    })
    observer.observe(target)
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    if (!seen) return
    let task: { cancel: () => void } | null = null
    let gone = false
    void file
      .getPage(page.page)
      .then((loaded) => {
        const target = canvas.current
        const context = target?.getContext('2d')
        if (gone || !target || !context) return
        const rotation = (loaded.rotate + page.turn) % 360
        const natural = loaded.getViewport({ scale: 1, rotation })
        const viewport = loaded.getViewport({ scale: THUMB_SIDE / Math.max(natural.width, natural.height), rotation })
        target.width = viewport.width
        target.height = viewport.height
        const render = loaded.render({ canvas: target, canvasContext: context, viewport })
        task = render
        // A page turned again before it was drawn cancels it: not an error.
        return render.promise
      })
      .catch(() => undefined)
    return () => {
      gone = true
      task?.cancel()
    }
  }, [seen, file, page.page, page.turn])

  return (
    <canvas
      ref={canvas}
      aria-hidden="true"
      className={`max-h-20 max-w-full rounded-sm bg-white ${page.removed ? 'opacity-20' : ''}`}
    />
  )
}

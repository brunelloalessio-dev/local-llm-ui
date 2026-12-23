import { useEffect, useRef, useState, type RefObject } from 'react'
import { TextLayer, type PDFDocumentProxy } from 'pdfjs-dist'

/** The words laid over the page on screen: the boxes pdf.js made, in the order of the page's text. */
export type PageLayer = { page: number; boxes: HTMLElement[] }

/**
 * Lays the text of the page over its picture, so it can be selected and coloured.
 *
 * @param pdf - the document, null while it opens
 * @param page - the page on screen
 * @param canvas - where the page is drawn
 * @returns `layer` for the box over the page, `shown` once the words are there, and `picture`, true when the page
 * has no text of its own
 */
export function usePdfTextLayer(
  pdf: PDFDocumentProxy | null,
  page: number,
  canvas: RefObject<HTMLCanvasElement | null>
) {
  const layer = useRef<HTMLDivElement>(null)
  const [shown, setShown] = useState<PageLayer | null>(null)
  const [picture, setPicture] = useState(0)

  useEffect(() => {
    const target = layer.current
    const drawn = canvas.current
    if (!pdf || !target || !drawn) return
    let gone = false
    let words: TextLayer | null = null
    let resized: ResizeObserver | null = null
    /** Lays the box over the page as large as it is on the screen now. */
    const fit = (width: number) => {
      target.style.left = `${drawn.offsetLeft}px`
      target.style.top = `${drawn.offsetTop}px`
      target.style.setProperty('--total-scale-factor', String(drawn.clientWidth / width))
    }
    void pdf
      .getPage(page)
      .then(async (proxy) => {
        const content = await proxy.getTextContent()
        if (gone) return
        if (!content.items.some((item) => 'str' in item && item.str.trim())) return setPicture(page)
        const viewport = proxy.getViewport({ scale: 1 })
        resized = new ResizeObserver(() => fit(viewport.width))
        resized.observe(drawn)
        fit(viewport.width)
        words = new TextLayer({ textContentSource: content, container: target, viewport })
        // A page turned before the words were laid cancels it: not an error.
        await words.render()
        if (!gone) setShown({ page, boxes: words.textDivs })
      })
      .catch(() => undefined)
    return () => {
      gone = true
      resized?.disconnect()
      words?.cancel()
      target.replaceChildren()
      setShown(null)
    }
  }, [pdf, page, canvas])

  return { layer, shown, picture: picture === page }
}

import { useEffect, useRef, useState } from 'react'
import { getDocument, type PDFDocumentProxy } from 'pdfjs-dist'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useLanguage } from '../../language'
// Sets the worker of pdf.js.
import '../../textDocument'
import { ZoomStage } from './ZoomStage'
import { Hint } from '../common/Hint'
import { usePdfFind } from './usePdfFind'

/** Longest side a page is drawn at: sharp enough to zoom in. */
const PAGE_SIDE = 2200

/**
 * The pages of a PDF, one at a time.
 *
 * @param props.data the bytes of the file
 * @param props.startPage the page to open at (1 when missing; the last one if the file is shorter)
 * @param props.read the text Fioca read from it, to search the pages that are only a picture
 * @returns the page with the arrows to turn it
 */
export function PdfPages({ data, startPage, read }: { data: Uint8Array; startPage?: number; read: string }) {
  const [pdf, setPdf] = useState<PDFDocumentProxy | null>(null)
  const [page, setPage] = useState(startPage ?? 1)
  const [broken, setBroken] = useState(false)
  const canvas = useRef<HTMLCanvasElement>(null)
  const labels = useLanguage().testi.chat.viewer
  const found = usePdfFind({ pdf, page, setPage, read }, canvas)

  useEffect(() => {
    // pdf.js takes the buffer for itself: it gets a copy.
    const loading = getDocument({ data: data.slice() })
    loading.promise.then(
      (loaded) => {
        setPdf(loaded)
        // A citation may name a page the file does not have: the last one is the nearest.
        setPage((current) => Math.min(current, loaded.numPages))
      },
      () => setBroken(true)
    )
    return () => void loading.destroy()
  }, [data])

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
  }, [pdf, page])

  if (broken) return <p className="p-4 text-sm text-white/70">{labels.broken}</p>
  return (
    <>
      <ZoomStage key={page}>
        <canvas ref={canvas} className="max-h-full max-w-full" />
        <div ref={found} className="pdf-words" aria-hidden="true" />
      </ZoomStage>
      {pdf && pdf.numPages > 1 && (
        <div className="flex items-center justify-center gap-3 py-2 text-sm">
          <Hint text={labels.previous}>
            <button
              type="button"
              className="btn-icon"
              aria-label={labels.previous}
              disabled={page <= 1}
              onClick={() => setPage(page - 1)}
            >
              <ChevronLeft size={18} />
            </button>
          </Hint>
          <span>{labels.page(page, pdf.numPages)}</span>
          <Hint text={labels.next}>
            <button
              type="button"
              className="btn-icon"
              aria-label={labels.next}
              disabled={page >= pdf.numPages}
              onClick={() => setPage(page + 1)}
            >
              <ChevronRight size={18} />
            </button>
          </Hint>
        </div>
      )}
    </>
  )
}

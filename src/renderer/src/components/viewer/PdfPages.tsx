import { useEffect, useRef, useState } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import type { Attachment } from '../../../../shared/types'
import { useLanguage } from '../../language'
import { ZoomStage } from './ZoomStage'
import { Hint } from '../common/Hint'
import { PagedText } from './PagedText'
import { SearchedText } from './SearchedText'
import { useOpenPdf } from './useOpenPdf'
import { usePdfFind } from './usePdfFind'
import { usePdfTextLayer } from './usePdfTextLayer'

/** Longest side a page is drawn at: sharp enough to zoom in. */
const PAGE_SIDE = 2200

/**
 * The pages of a PDF, one at a time.
 *
 * @param props.data the bytes of the file
 * @param props.doc the attachment: its name, and the text Fioca read, to search the pages that are only a picture and
 * to show when the file stays locked
 * @param props.startPage the page to open at (1 when missing; the last one if the file is shorter)
 * @returns the page with the arrows to turn it
 */
export function PdfPages({ data, startPage, doc }: { data: Uint8Array; startPage?: number; doc: Attachment }) {
  const { nome: name, testo: read } = doc
  const { pdf, problem } = useOpenPdf(data, name)
  const [asked, setPage] = useState(startPage ?? 1)
  // A citation may name a page the file does not have: the last one is the nearest.
  const page = Math.min(asked, pdf?.numPages ?? asked)
  const canvas = useRef<HTMLCanvasElement>(null)
  const { chat, pdfPassword } = useLanguage().testi
  const labels = chat.viewer
  const { layer, shown, picture } = usePdfTextLayer(pdf, page, canvas)
  usePdfFind({ pdf, page, setPage, read }, shown)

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

  if (problem === 'locked')
    return (
      <div className="min-h-0 flex-1 overflow-y-auto px-4 py-3">
        <p className="mx-auto mb-3 max-w-2xl text-xs text-white/70">{pdfPassword.textOnly}</p>
        <SearchedText>
          <PagedText text={read} page={startPage} />
        </SearchedText>
      </div>
    )
  if (problem) return <p className="p-4 text-sm text-white/70">{labels.broken}</p>
  return (
    <>
      <ZoomStage key={page}>
        <canvas ref={canvas} className="max-h-full max-w-full" />
        <div ref={layer} className="pdf-words" data-quotable data-page={page} aria-hidden="true" />
      </ZoomStage>
      {picture && <p className="px-4 pt-2 text-center text-xs text-white/70">{labels.pictureOnly}</p>}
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

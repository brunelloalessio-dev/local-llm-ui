import { useRef, useState, type MouseEvent } from 'react'
import type { Attachment } from '../../../../shared/types'
import { useLanguage } from '../../language'
import { ZoomStage } from './ZoomStage'
import { PageTurner } from './PageTurner'
import { usePdfDrawing } from './usePdfDrawing'
import { PagedText } from './PagedText'
import { SearchedText } from './SearchedText'
import { useOpenPdf } from './useOpenPdf'
import { usePdfFind } from './usePdfFind'
import { usePdfTextLayer } from './usePdfTextLayer'
import { usePdfNotes } from './usePdfNotes'
import { PageMarks } from './PageMarks'
import { useMarking } from './marking'
import { useSpokenInPdf } from './spokenPlace'
import { markHas } from '../../../../shared/pdfMarks'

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
  const { pdf, problem, secret } = useOpenPdf(data, name)
  const [asked, setPage] = useState(startPage ?? 1)
  // A citation may name a page the file does not have: the last one is the nearest.
  const page = Math.min(asked, pdf?.numPages ?? asked)
  const canvas = useRef<HTMLCanvasElement>(null)
  const { chat, pdfPassword, marks: markWords } = useLanguage().testi
  const labels = chat.viewer
  const { layer, shown, picture } = usePdfTextLayer(pdf, page, canvas)
  usePdfFind({ pdf, page, setPage, read }, shown)
  const notes = usePdfNotes(pdf, page)
  useSpokenInPdf({ page, setPage, layer, ready: shown?.page === page })
  const marking = useMarking()

  /** A click on the words of a mark opens it: the words lie over the mark, so it never feels the click itself. */
  const openMark = (event: MouseEvent<HTMLElement>) => {
    if (!marking || !window.getSelection()?.isCollapsed) return
    const box = event.currentTarget.getBoundingClientRect()
    const at = { x: (event.clientX - box.left) / box.width, y: (event.clientY - box.top) / box.height }
    // The last one put is the one seen on top.
    const mark = marking.marks.findLast((one) => one.page === page && markHas(one, at))
    if (mark) marking.pick({ id: mark.id })
  }

  usePdfDrawing(pdf, page, canvas)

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
        <PageMarks canvas={canvas} page={page} notes={notes} />
        <div
          ref={layer}
          className="pdf-words"
          data-quotable
          data-page={page}
          data-markable={secret ? undefined : ''}
          aria-hidden="true"
          onClick={openMark}
        />
      </ZoomStage>
      {picture && <p className="px-4 pt-2 text-center text-xs text-white/70">{labels.pictureOnly}</p>}
      {secret && pdf && <p className="px-4 pt-2 text-center text-xs text-white/70">{markWords.locked}</p>}
      {pdf && pdf.numPages > 1 && <PageTurner page={page} total={pdf.numPages} onTurn={setPage} />}
    </>
  )
}

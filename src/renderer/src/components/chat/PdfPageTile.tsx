import type { PDFDocumentProxy } from 'pdfjs-dist'
import { useLanguage } from '../../language'
import { PdfThumb } from './PdfThumb'
import { usePdfCardState } from './usePdfCard'

/**
 * One page on the PDF card: its picture and its number. A tap selects it, for the buttons under the pages.
 *
 * @param props.place its place among the pages of the card
 * @param props.file the file it comes from, or null when it cannot be drawn
 * @returns the page
 */
export function PdfPageTile({ place, file }: { place: number; file: PDFDocumentProxy | null }) {
  const words = useLanguage().testi.pdf
  const { card, pages, selected, select } = usePdfCardState()
  const page = pages[place]
  const name = words.page(page.page, card.sources[page.source].name)
  return (
    <button
      type="button"
      aria-pressed={selected === place}
      aria-label={page.removed ? `${name}, ${words.removed}` : name}
      onClick={() => select(place)}
      className={`flex min-w-0 flex-col items-center gap-1 rounded-lg p-1 hover:bg-white/5 ${selected === place ? 'bg-white/10 ring-1 ring-cream' : ''}`}
    >
      <span className="grid h-20 w-full place-items-center">{file && <PdfThumb file={file} page={page} />}</span>
      <span className="max-w-full truncate text-xs tabular-nums text-white/70">
        {page.removed ? words.removed : page.page}
        {card.operation === 'dividi' && !page.removed ? ` · ${words.part(page.part + 1)}` : ''}
      </span>
    </button>
  )
}

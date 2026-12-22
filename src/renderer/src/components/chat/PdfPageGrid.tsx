import { RotateCw, Trash2, Undo2 } from 'lucide-react'
import { useLanguage } from '../../language'
import { PdfPageTile } from './PdfPageTile'
import { usePdfCardState } from './usePdfCard'
import { usePdfFiles } from './usePdfFiles'

/**
 * The pages of a PDF card as they will be saved, small, four in a row, with what can be done to the selected one:
 * turn it, take it out or put it back. No props: it reads the state of the card.
 *
 * @returns the pages and the line under them
 */
export function PdfPageGrid() {
  const words = useLanguage().testi.pdf
  const { card, pages, selected, turnSelected, toggleSelected } = usePdfCardState()
  const files = usePdfFiles(card.sources)
  const page = selected === null ? null : pages[selected]
  return (
    <>
      <div className="mt-3 grid max-h-80 grid-cols-4 gap-1.5 overflow-y-auto p-px">
        {pages.map((item, place) => (
          <PdfPageTile key={place} place={place} file={files?.[item.source] ?? null} />
        ))}
      </div>
      {files?.includes(null) && <p className="mt-2 text-xs text-white/70">{words.noPreview}</p>}
      <div className="mt-2 flex min-h-9 flex-wrap items-center gap-2">
        {page ? (
          <>
            <button type="button" className="btn btn-outline" disabled={page.removed} onClick={turnSelected}>
              <RotateCw size={14} aria-hidden="true" />
              {words.turn}
            </button>
            <button type="button" className="btn btn-outline" onClick={toggleSelected}>
              {page.removed ? <Undo2 size={14} aria-hidden="true" /> : <Trash2 size={14} aria-hidden="true" />}
              {page.removed ? words.putBack : words.remove}
            </button>
          </>
        ) : (
          <p className="text-xs text-white/70">{words.hint}</p>
        )}
      </div>
    </>
  )
}

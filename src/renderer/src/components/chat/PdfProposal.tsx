import { FileStack } from 'lucide-react'
import { keepsForm, type PdfOnMessage } from '../../../../shared/pdfCard'
import type { UiMessage } from '../../../../shared/types'
import { useLanguage } from '../../language'
import { PdfExtras } from '../pdfSign/PdfExtras'
import { SignScreen } from '../pdfSign/SignScreen'
import { PdfFields } from './PdfFields'
import { PdfPageGrid } from './PdfPageGrid'
import { PdfCardContext, usePdfCard } from './usePdfCard'

/**
 * A PDF card still to answer: what will be made, its pages or its fields, «Save PDF…» and «No». From a phone the
 * files cannot be read: it says which they are, and that saving is done on the computer.
 *
 * @param props.message the answer carrying the card
 * @param props.card the card
 * @returns the card
 */
export function PdfProposal({ message, card }: { message: UiMessage; card: PdfOnMessage }) {
  const words = useLanguage().testi.pdf
  const state = usePdfCard(message, card)
  const parts = new Set(state.kept.map((page) => page.part)).size
  const flattened =
    card.sources.some((source) => source.form) &&
    !keepsForm(
      state.kept,
      card.sources.map((source) => source.pages)
    )
  const here = Boolean(window.lume.decidePdf)
  // A card made for signing offers the signature first, and saving once it is on a page.
  const toSign = card.operation === 'firma' && !Object.keys(state.stamps.places).length
  const lastPage = state.pages.findLastIndex((page) => !page.removed)
  return (
    <PdfCardContext.Provider value={state}>
      <div className="answer-card">
        <p className="card-head">
          <FileStack size={14} aria-hidden="true" />
          {card.sources.every((source) => source.photo) && ['unisci', 'numera'].includes(card.operation)
            ? words.photosTitle
            : words.title[card.operation](card.sources.length)}
          <span className="ml-auto tabular-nums">
            {parts > 1 ? `${words.files(parts)} · ` : ''}
            {words.pages(state.kept.length)}
          </span>
        </p>
        <p className="mt-2 break-words text-sm">
          {card.sources.map((source) => (source.photo ? words.photo(source.photo) : source.name)).join(' + ')}
        </p>
        {here && (card.fields ? <PdfFields /> : <PdfPageGrid />)}
        {here && <PdfExtras />}
        {card.sources.some((source) => source.signed) && (
          <p className="mt-2 text-xs text-amber-100/80">{words.signed}</p>
        )}
        {flattened && <p className="mt-2 text-xs text-amber-100/80">{words.flattened}</p>}
        {state.problem && <p className="mt-2 text-xs text-red-300">{state.problem}</p>}
        {here ? (
          <div className="mt-3 flex gap-2">
            <button
              type="button"
              className="btn btn-solid"
              disabled={state.waiting || !state.kept.length}
              onClick={() => void (toSign ? state.stamps.open(lastPage) : state.answer('salva'))}
            >
              {toSign ? words.sign.put : parts > 1 ? words.saveParts : words.save}
            </button>
            <button
              type="button"
              className="btn btn-ghost"
              disabled={state.waiting}
              onClick={() => void state.answer('no')}
            >
              {words.no}
            </button>
          </div>
        ) : (
          <p className="mt-2 text-xs text-white/70">{words.onlyComputer}</p>
        )}
        {state.stamps.signing !== null && <SignScreen place={state.stamps.signing} />}
      </div>
    </PdfCardContext.Provider>
  )
}

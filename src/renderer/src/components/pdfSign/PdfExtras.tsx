import { Hash, Signature } from 'lucide-react'
import { useLanguage } from '../../language'
import { ChoiceNameContext } from '../common/choiceName'
import { Select } from '../common/Select'
import type { NumberSpot } from '../../../../shared/pdfStamps'
import { usePdfCardState } from '../chat/usePdfCard'

/**
 * What can be added on top of the pages of a PDF card: page numbers and the signature. No props: it reads the
 * state of the card.
 *
 * @returns the menu of the numbers, the button that signs, and which pages are signed
 */
export function PdfExtras() {
  const words = useLanguage().testi.pdf
  const { card, pages, stamps } = usePdfCardState()
  const kept = pages.flatMap((page, index) => (page.removed ? [] : [index]))
  const signed = kept.flatMap((place, index) => (stamps.places[place] ? [index + 1] : []))
  const spots: [NumberSpot | '', string][] = [
    ['', words.numbers.none],
    ['center', words.numbers.center],
    ['right', words.numbers.right]
  ]
  return (
    <div className="mt-3 flex flex-wrap items-center gap-2">
      <ChoiceNameContext.Provider value={{ label: words.numbers.label, icon: <Hash size={14} aria-hidden="true" /> }}>
        <Select
          value={stamps.numbers}
          options={spots}
          onChange={(spot) => stamps.setNumbers(spot as NumberSpot | '')}
        />
      </ChoiceNameContext.Provider>
      {(card.operation !== 'firma' || signed.length > 0) && (
        <button
          type="button"
          className="btn btn-outline"
          disabled={!kept.length}
          onClick={() => void stamps.open(signed.length ? kept[signed[0] - 1] : kept[kept.length - 1])}
        >
          <Signature size={14} aria-hidden="true" />
          {signed.length ? words.sign.change : words.sign.put}
        </button>
      )}
      {signed.length > 0 && <p className="text-xs text-white/70">{words.sign.on(signed.join(', '))}</p>}
    </div>
  )
}

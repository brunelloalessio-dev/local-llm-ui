import { useLanguage } from '../../language'
import { useLedgerView } from './ledgerView'
import type { LedgerPlace } from './useLedger'

/**
 * The document a line comes from: a click opens it at its page.
 *
 * @param props.place the document
 * @returns the button
 */
export function LedgerSource({ place }: { place: LedgerPlace }) {
  const words = useLanguage().testi.dossier
  const { open } = useLedgerView()
  const said = `${place.name}${place.page === null ? '' : `, ${words.page(place.page)}`}`
  return (
    <button
      type="button"
      aria-label={words.openAt(said)}
      onClick={() => open(place)}
      className="block max-w-full truncate text-xs underline decoration-white/30 underline-offset-2 hover:decoration-white"
    >
      {said}
    </button>
  )
}

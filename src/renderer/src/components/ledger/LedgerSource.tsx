import { SourceLink } from '../dossier/SourceLink'
import { useLedgerView } from './ledgerView'
import type { LedgerPlace } from './useLedger'

/**
 * The document a line of the ledger comes from: a click opens it at its page.
 *
 * @param props.place the document
 * @returns the button
 */
export function LedgerSource({ place }: { place: LedgerPlace }) {
  const { open } = useLedgerView()
  return <SourceLink source={{ document: place.name, page: place.page }} onOpen={() => open(place)} />
}

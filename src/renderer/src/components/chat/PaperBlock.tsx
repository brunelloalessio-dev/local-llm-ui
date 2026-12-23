import type { PaperCard as Paper } from '../../../../shared/paper'
import { PaperCard } from './PaperCard'
import { PaperViewContext } from './paperView'
import { usePaper } from './usePaper'

/**
 * Holds the fields of the card of a paper, for its pieces to read.
 *
 * @param props.card what was read
 * @returns the card
 */
export function PaperBlock({ card }: { card: Paper }) {
  const view = usePaper(card)
  return (
    <PaperViewContext.Provider value={{ ...view, card }}>
      <PaperCard />
    </PaperViewContext.Provider>
  )
}

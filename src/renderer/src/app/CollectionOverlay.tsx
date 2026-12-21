import { CloseSheetContext } from '../components/common/closeSheet'
import { CollectionSheet } from '../components/kept/CollectionSheet'
import { showKept, useKeptOpen } from '../components/kept/keptStore'

/**
 * The collection of kept things, when it has been asked for.
 *
 * @returns the sheet, or nothing
 */
export function CollectionOverlay() {
  const open = useKeptOpen()
  if (!open) return null
  return (
    <CloseSheetContext.Provider value={() => showKept(false)}>
      <CollectionSheet />
    </CloseSheetContext.Provider>
  )
}

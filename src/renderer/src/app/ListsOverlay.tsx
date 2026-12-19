import { CloseSheetContext } from '../components/common/closeSheet'
import { ListsSheet } from '../components/lists/ListsSheet'
import { showLists, useListsOpen } from '../components/lists/listsSheetStore'

/**
 * The sheet of the lists, when the sidebar has asked for it.
 *
 * @returns the sheet, or nothing
 */
export function ListsOverlay() {
  const open = useListsOpen()
  if (!open) return null
  return (
    <CloseSheetContext.Provider value={() => showLists(false)}>
      <ListsSheet />
    </CloseSheetContext.Provider>
  )
}

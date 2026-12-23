import { CloseSheetContext } from '../components/common/closeSheet'
import { TagNamesSheet } from '../components/sidebar/TagNamesSheet'
import { showTagNames, useTagNamesOpen } from '../components/sidebar/tagNamesStore'

/**
 * The sheet with the names of the colours, when the menu of a chat has asked for it.
 *
 * @returns the sheet, or nothing
 */
export function TagNamesOverlay() {
  if (!useTagNamesOpen()) return null
  return (
    <CloseSheetContext.Provider value={() => showTagNames(false)}>
      <TagNamesSheet />
    </CloseSheetContext.Provider>
  )
}

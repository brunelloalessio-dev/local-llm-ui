import { CloseSheetContext } from '../components/common/closeSheet'
import { TidySheet } from '../components/tidy/TidySheet'
import { showTidy, useTidyOpen } from '../components/tidy/tidyStore'

/**
 * The tidying of the Downloads over the chat, when it is open. With no props.
 *
 * @returns the sheet, or nothing
 */
export function TidyOverlay() {
  if (!useTidyOpen()) return null
  return (
    <CloseSheetContext.Provider value={() => showTidy(false)}>
      <TidySheet />
    </CloseSheetContext.Provider>
  )
}

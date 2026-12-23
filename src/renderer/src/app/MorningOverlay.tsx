import { CloseSheetContext } from '../components/common/closeSheet'
import { MorningSheet } from '../components/morning/MorningSheet'
import { showMorning, useMorningOpen } from '../components/morning/morningStore'

/**
 * The morning sheet over the chat, when it is open. With no props.
 *
 * @returns the sheet, or nothing
 */
export function MorningOverlay() {
  if (!useMorningOpen()) return null
  return (
    <CloseSheetContext.Provider value={() => showMorning(false)}>
      <MorningSheet />
    </CloseSheetContext.Provider>
  )
}

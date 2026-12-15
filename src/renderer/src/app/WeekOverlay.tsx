import { CloseSheetContext } from '../components/common/closeSheet'
import { WeekSheet } from '../components/sidebar/WeekSheet'
import { showWeek, useWeekOpen } from '../components/sidebar/weekSheetStore'

/**
 * The week sheet, when the sidebar has asked for it.
 *
 * @returns the sheet, or nothing
 */
export function WeekOverlay() {
  const open = useWeekOpen()
  if (!open) return null
  return (
    <CloseSheetContext.Provider value={() => showWeek(false)}>
      <WeekSheet />
    </CloseSheetContext.Provider>
  )
}

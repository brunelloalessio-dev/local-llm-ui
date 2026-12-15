import { CloseSheetContext } from '../components/common/closeSheet'
import { MeetingSheet } from '../components/composer/MeetingSheet'
import { showMeetings, useMeetingsOpen } from '../components/composer/meetingListStore'

/**
 * The meetings sheet, when the meeting button has asked for it.
 *
 * @returns the sheet, or nothing
 */
export function MeetingsOverlay() {
  const open = useMeetingsOpen()
  if (!open) return null
  return (
    <CloseSheetContext.Provider value={() => showMeetings(false)}>
      <MeetingSheet />
    </CloseSheetContext.Provider>
  )
}

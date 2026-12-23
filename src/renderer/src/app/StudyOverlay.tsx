import { CloseSheetContext } from '../components/common/closeSheet'
import { StudySheet } from '../components/study/StudySheet'
import { showStudy, useStudySheetOpen } from '../components/study/studyStore'

/**
 * The cards of today over the chat, when they are open. With no props.
 *
 * @returns the sheet, or nothing
 */
export function StudyOverlay() {
  if (!useStudySheetOpen()) return null
  return (
    <CloseSheetContext.Provider value={() => showStudy(false)}>
      <StudySheet />
    </CloseSheetContext.Provider>
  )
}

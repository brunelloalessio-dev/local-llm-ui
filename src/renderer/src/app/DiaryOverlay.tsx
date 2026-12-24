import { CloseSheetContext } from '../components/common/closeSheet'
import { DiarySheet } from '../components/diary/DiarySheet'
import { showDiary, useDiaryOpen } from '../components/diary/diaryStore'

/**
 * The diary over the chat, when it is open. With no props.
 *
 * @returns the sheet, or nothing
 */
export function DiaryOverlay() {
  // Only the computer's window has it: like every document of a project, its pages do not travel.
  if (!useDiaryOpen() || !window.lume.diary) return null
  return (
    <CloseSheetContext.Provider value={() => showDiary(false)}>
      <DiarySheet />
    </CloseSheetContext.Provider>
  )
}

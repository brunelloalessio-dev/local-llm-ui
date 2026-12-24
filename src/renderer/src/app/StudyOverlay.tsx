import { useState } from 'react'
import { CloseSheetContext } from '../components/common/closeSheet'
import { QuizScreen } from '../components/study/QuizScreen'
import { StudySheet } from '../components/study/StudySheet'
import { showStudy, useStudySheetOpen } from '../components/study/studyStore'

/**
 * The cards of today over the chat, when they are open, as a sheet or asked aloud. With no props.
 *
 * @returns the sheet, or nothing
 */
export function StudyOverlay() {
  const open = useStudySheetOpen()
  const [aloud, setAloud] = useState(false)
  if (!open) return null
  // ! One or the other: the sheet reads its cards again when the voice is over, without those just answered.
  if (aloud) return <QuizScreen onClose={() => setAloud(false)} />
  return (
    <CloseSheetContext.Provider value={() => showStudy(false)}>
      <StudySheet onAloud={() => setAloud(true)} />
    </CloseSheetContext.Provider>
  )
}

import { CloseSheetContext } from '../components/common/closeSheet'
import { FirstTries } from '../components/onboarding/FirstTries'
import { FirstTriesContext, type FirstTriesState } from '../components/onboarding/firstTriesState'
import { useOpenOverlays, useSheetActions, useSheetData } from './sheetState'

/**
 * The sheet of the first things to try, with what it needs from the app. With no props.
 *
 * @returns the sheet
 */
export function TriesOverlay() {
  const { setSheet } = useOpenOverlays()
  const { settings, tries } = useSheetData()
  const { applySettings, startTry } = useSheetActions()
  const value: FirstTriesState = {
    done: tries.done,
    onPhoneConnected: tries.markPhone,
    onTry: (firstTry) => void startTry(firstTry),
    onCheckSetup: window.lume.preparazione ? () => setSheet('preparazione') : undefined
  }
  return (
    <CloseSheetContext.Provider value={() => setSheet(null)}>
      <FirstTriesContext.Provider value={value}>
        <FirstTries settings={settings} onSettings={applySettings} />
      </FirstTriesContext.Provider>
    </CloseSheetContext.Provider>
  )
}

import { AutomationsSheet } from '../components/automations/AutomationsSheet'
import { AutomationsContext, type AutomationsState } from '../components/automations/automationsState'
import { CloseSheetContext } from '../components/common/closeSheet'
import { useOpenOverlays, useSheetActions, useSheetData } from './sheetState'

/**
 * The sheet of the automations, with what it needs from the app. With no props.
 *
 * @returns the sheet
 */
export function AutomationsOverlay() {
  const { setSheet } = useOpenOverlays()
  const { state, settings, busy } = useSheetData()
  const { mergeSnapshot, mutate, setPendingSearch, setHint } = useSheetActions()
  const value: AutomationsState = {
    automations: state.automazioni ?? [],
    notebooks: settings.quaderni,
    readOnly: window.lume.kind === 'remote' && !settings.richiediCodice,
    busy,
    onState: mergeSnapshot,
    onOpenChat: (chatId, snapshot) => {
      setSheet(null)
      setPendingSearch('')
      setHint('')
      mergeSnapshot(snapshot, chatId)
      void mutate(() => window.lume.setActive(chatId), true)
    }
  }
  return (
    <CloseSheetContext.Provider value={() => setSheet(null)}>
      <AutomationsContext.Provider value={value}>
        <AutomationsSheet />
      </AutomationsContext.Provider>
    </CloseSheetContext.Provider>
  )
}

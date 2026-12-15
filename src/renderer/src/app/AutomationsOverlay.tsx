import { useEffect } from 'react'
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
  const { setSheet, automationSeed, setAutomationSeed } = useOpenOverlays()
  const { state, settings, busy } = useSheetData()
  const { mergeSnapshot, mutate, setPendingSearch, setHint } = useSheetActions()
  // The proposal is for this opening only: the next one starts from the list.
  useEffect(() => () => setAutomationSeed(null), [setAutomationSeed])
  const value: AutomationsState = {
    seed: automationSeed,
    automations: state.automazioni ?? [],
    notebooks: settings.quaderni,
    readOnly: window.lume.kind === 'remote' && !settings.richiediCodice,
    busy,
    pausedUntil: settings.automationsPausedUntil,
    onPause: (until) => void mutate(() => window.lume.saveSettings({ automationsPausedUntil: until }), true),
    chats: state.conversations,
    onOpenRun: (chatId) => value.onOpenChat(chatId, state),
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

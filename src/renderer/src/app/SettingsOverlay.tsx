import { baseNotebook } from '../../../shared/notebooks'
import { CloseSheetContext } from '../components/common/closeSheet'
import { SettingsModal } from '../components/settings/SettingsModal'
import { SettingsHostContext, type SettingsHost } from '../components/settings/settingsState'
import { useOpenOverlays, useSheetActions, useSheetData } from './sheetState'

/**
 * The Settings over the chat, when open: it says what saving, restoring and the checklist do.
 * With no props.
 *
 * @returns the sheet, or nothing while the settings are closed
 */
export function SettingsOverlay() {
  const { settingsOpen, setSettingsOpen, setSheet } = useOpenOverlays()
  const { settings, state } = useSheetData()
  const { mergeSnapshot, setStatus } = useSheetActions()
  if (!settingsOpen) return null
  const host: SettingsHost = {
    saved: settings,
    permissions: state.device?.permissions,
    onSave: (edited) => {
      // ! A phone may have changed the projects while this was open: only the rest is saved from here.
      const mine = baseNotebook(edited.quaderni || settings.quaderni)
      const notebooks = settings.quaderni.map((notebook) => (notebook.id === mine.id ? mine : notebook))
      void window.lume.saveSettings({ ...edited, quaderni: notebooks }).then((snapshot) => {
        mergeSnapshot(snapshot)
        setSettingsOpen(false)
        void window.lume.ollamaStatus().then(setStatus)
      })
    },
    onSaveNow: (edited) => {
      // A switch saves only its own setting and leaves the sheet open.
      return window.lume.saveSettings(edited).then((snapshot) => {
        mergeSnapshot(snapshot)
        void window.lume.ollamaStatus().then(setStatus)
      })
    },
    onImported: (snapshot) => {
      mergeSnapshot(snapshot, snapshot.activeId)
      setSettingsOpen(false)
    },
    onCheckSetup: window.lume.preparazione
      ? () => {
          setSettingsOpen(false)
          setSheet('preparazione')
        }
      : undefined,
    onTries: () => {
      setSettingsOpen(false)
      setSheet('prove')
    },
    onNews: () => {
      setSettingsOpen(false)
      setSheet('novita')
    }
  }
  return (
    <CloseSheetContext.Provider value={() => setSettingsOpen(false)}>
      <SettingsHostContext.Provider value={host}>
        <SettingsModal />
      </SettingsHostContext.Provider>
    </CloseSheetContext.Provider>
  )
}

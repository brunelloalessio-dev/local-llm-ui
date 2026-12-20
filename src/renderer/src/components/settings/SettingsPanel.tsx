import { useState } from 'react'
import { linguaDa } from '../../../../shared/lingue/index'
import { LanguageContext, useLanguage } from '../../language'
import { CloseSheetContext, useCloseSheet } from '../common/closeSheet'
import { Modal } from '../common/Modal'
import { openInvalidTab, saveSettings } from './settingsSave'
import { useSettingsForm, useSettingsHost } from './settingsState'
import { useSettingsFrame } from './settingsFrame'
import { SettingsFooter } from './SettingsFooter'
import { SettingsHeader } from './SettingsHeader'
import { SettingsNav } from './SettingsNav'
import { SettingsPages } from './SettingsPages'
import { SETTINGS_FORM_ID, UnsavedChoice } from './UnsavedChoice'
import { useSheetDrag } from './useSheetDrag'

/**
 * The Settings sheet itself: backdrop, form, tabs and buttons.
 * The copy being edited comes from the contexts around it.
 *
 * @returns the sheet over a dark backdrop
 */
export function SettingsPanel() {
  const closeNow = useCloseSheet()
  const { saved } = useSettingsHost()
  const [asking, setAsking] = useState(false)
  const frame = useSettingsFrame()
  const { form } = useSettingsForm()
  // Switches save by themselves, so what differs from the saved copy is typed text waiting for «Salva».
  const unsaved = JSON.stringify(form) !== JSON.stringify(saved)
  const onClose = () => (unsaved ? setAsking(true) : closeNow())
  const drag = useSheetDrag(onClose)
  const title = useLanguage().testi.barra.impostazioni
  // From the choice in the sheet, not the saved one: the new language shows right away.
  const language = linguaDa(form.lingua, navigator.language)
  return (
    <LanguageContext.Provider value={language}>
      <CloseSheetContext.Provider value={onClose}>
        <div
          lang={language}
          className="sheet-shade fixed inset-0 z-40 flex items-end justify-center bg-black/70 p-3 sm:items-center sm:p-6"
        >
          <Modal label={title} onClose={onClose}>
            <form
              id={SETTINGS_FORM_ID}
              ref={drag.panel}
              className={`sheet-panel app-no-drag flex h-[min(640px,92dvh)] w-full max-w-2xl flex-col overflow-hidden rounded-t-3xl border border-white/10 bg-raised shadow-2xl sm:rounded-2xl ${drag.dragging ? 'is-dragging' : ''}`}
              style={drag.pull > 0 ? { transform: `translateY(${drag.pull}px)` } : undefined}
              onInvalidCapture={(event) => openInvalidTab(event, frame)}
              onSubmit={(event) => saveSettings(event, form, frame)}
            >
              <div className="sheet-handle mx-auto h-6 w-full shrink-0 sm:hidden" aria-hidden="true">
                <span className="mx-auto mt-2 block h-1 w-10 rounded-full bg-white/25" />
              </div>
              <SettingsHeader />
              <div className="flex min-h-0 flex-1 flex-col border-t border-white/10 sm:flex-row">
                <SettingsNav />
                <SettingsPages />
              </div>
              <SettingsFooter />
            </form>
          </Modal>
          {asking && <UnsavedChoice onDiscard={closeNow} onBack={() => setAsking(false)} />}
        </div>
      </CloseSheetContext.Provider>
    </LanguageContext.Provider>
  )
}

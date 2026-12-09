import { useEffect, useState } from 'react'
import { externalService } from '../../../../shared/modelLocation'
import { useLanguage } from '../../language'
import { SettingsGroup } from './SettingsGroup'
import { Switch } from './Switch'
import { Toggle } from './Toggle'
import { useSettingsForm } from './settingsState'

/**
 * The switch that lets the model read the Mac's Calendar. Off to begin with.
 * It adds yellow notes: with a model that goes online the appointments are not read; with the
 * ad-hoc signature of the public `.dmg` the permission may be asked again after each update (button
 * to the macOS page).
 * No props: it edits the settings form. ! Shown only on the Mac that acts as server.
 *
 * @returns the group with the switch and its notes
 */
export function CalendarSetting() {
  const { form, set } = useSettingsForm()
  const t = useLanguage().testi.calendar.settings
  const [adHoc, setAdHoc] = useState(false)
  useEffect(() => {
    void window.lume.calendarPermission?.adHoc().then(setAdHoc)
  }, [])
  const online = externalService(form, form.defaultModel) !== null

  return (
    <SettingsGroup>
      <Toggle name={t.title} note={`${t.text} ${t.firstUse}`}>
        <Switch checked={form.calendarOn} onChange={(on) => set('calendarOn', on)} />
      </Toggle>
      <p className="px-4 pb-3 text-xs leading-5 text-white/45">{`${t.noWeb} ${t.computerOnly}`}</p>
      {form.calendarOn && (
        <Toggle name={t.writeTitle} note={t.writeText}>
          <Switch checked={form.calendarWriteOn} onChange={(on) => set('calendarWriteOn', on)} />
        </Toggle>
      )}
      {form.calendarOn && online && <p className="px-4 py-3 text-xs leading-5 text-amber-100/80">{t.online}</p>}
      {form.calendarOn && adHoc && (
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2 px-4 py-3 text-xs leading-5 text-amber-100/80">
          <p className="min-w-0 flex-1">{t.adHoc}</p>
          <button
            type="button"
            className="press rounded-full bg-white/10 px-3 py-1.5 text-white/90"
            onClick={() => void window.lume.calendarPermission?.openSettings()}
          >
            {t.openSystem}
          </button>
        </div>
      )}
    </SettingsGroup>
  )
}

import { externalService } from '../../../../shared/modelLocation'
import { useLanguage } from '../../language'
import { SettingsGroup } from './SettingsGroup'
import { Switch } from './Switch'
import { Toggle } from './Toggle'
import { useSettingsForm } from './settingsState'

/**
 * The switch that lets the model read the Mac's Calendar. Off to begin with.
 * With a model that goes online it adds a yellow note: the appointments are not read then.
 * No props: it edits the settings form. ! Shown only on the Mac that acts as server.
 *
 * @returns the group with the switch and its notes
 */
export function CalendarSetting() {
  const { form, set } = useSettingsForm()
  const t = useLanguage().testi.calendar.settings
  const online = externalService(form, form.defaultModel) !== null

  return (
    <SettingsGroup>
      <Toggle name={t.title} note={`${t.text} ${t.firstUse}`}>
        <Switch checked={form.calendarOn} onChange={(on) => set('calendarOn', on)} />
      </Toggle>
      <p className="px-4 pb-3 text-xs leading-5 text-white/45">{`${t.noWeb} ${t.computerOnly}`}</p>
      {form.calendarOn && online && <p className="px-4 py-3 text-xs leading-5 text-amber-100/80">{t.online}</p>}
    </SettingsGroup>
  )
}

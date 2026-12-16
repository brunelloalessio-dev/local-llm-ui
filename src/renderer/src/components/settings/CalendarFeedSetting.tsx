import { externalService } from '../../../../shared/modelLocation'
import { feedUrl } from '../../../../shared/ics'
import { useLanguage } from '../../language'
import { Field } from './Field'
import { SettingsGroup } from './SettingsGroup'
import { Switch } from './Switch'
import { Toggle } from './Toggle'
import { useSettingsForm } from './settingsState'

/**
 * The Calendar on a computer that is not a Mac: the private address (it stays on this computer,
 * like the API key) and the switch that lets the model propose an event. Confirming opens a file.
 * No props: it edits the settings form. ! Shown only on the computer that acts as server.
 *
 * @returns the group
 */
export function CalendarFeedSetting() {
  const { form, set, toggle } = useSettingsForm()
  const t = useLanguage().testi.calendar.settings
  const online = externalService(form, form.defaultModel) !== null
  const ready = feedUrl(form.calendarUrl) !== null

  return (
    <SettingsGroup>
      <Field label={t.feedTitle} hint={t.feedNote}>
        <input
          type="password"
          value={form.calendarUrl}
          onChange={(event) => {
            const value = event.target.value
            set('calendarUrl', value)
            // The address is the reading switch: empty means the model cannot read.
            set('calendarOn', feedUrl(value) !== null)
          }}
          className="field"
          spellCheck={false}
          autoComplete="off"
          placeholder={t.feedPlaceholder}
        />
      </Field>
      <p className="px-4 pb-3 text-xs leading-5 text-white/70">{`${t.noWeb} ${t.computerOnly}`}</p>
      <Toggle name={t.writeFileTitle} note={t.writeFileText}>
        <Switch checked={form.calendarWriteOn} onChange={(on) => toggle('calendarWriteOn', on)} />
      </Toggle>
      {ready && online && <p className="px-4 py-3 text-xs leading-5 text-amber-100/80">{t.online}</p>}
    </SettingsGroup>
  )
}

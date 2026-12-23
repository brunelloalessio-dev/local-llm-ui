import { useEffect, useState } from 'react'
import { externalService } from '../../../../shared/modelLocation'
import { useLanguage } from '../../language'
import { SettingsGroup } from './SettingsGroup'
import { Switch } from './Switch'
import { Toggle } from './Toggle'
import { useSettingsForm } from './settingsState'

/**
 * The switches for the Mac's Calendar and Reminders: reading the Calendar (off to begin with),
 * proposing events and reminders (always shown, greyed out until reading the Calendar is on), and
 * reading the reminders still to do (its own switch, off to begin with), and the birthdays of the Contacts (the same).
 * It adds yellow notes: with a model that goes online the appointments are not read; with the
 * ad-hoc signature of the public `.dmg` the permission may be asked again after each update (button
 * to the macOS page).
 * No props: it edits the settings form. ! Shown only on the Mac that acts as server.
 *
 * @returns the group with the switch and its notes
 */
export function CalendarSetting() {
  const { form, toggle } = useSettingsForm()
  const texts = useLanguage().testi
  const t = texts.calendar.settings
  const r = texts.reminders.settings
  const [adHoc, setAdHoc] = useState(false)
  useEffect(() => {
    void window.lume.calendarPermission?.adHoc().then(setAdHoc)
  }, [])
  const online = externalService(form, form.defaultModel) !== null

  return (
    <SettingsGroup>
      <Toggle name={t.title} note={`${t.text} ${t.firstUse}`}>
        <Switch checked={form.calendarOn} onChange={(on) => toggle('calendarOn', on)} />
      </Toggle>
      <p className="px-4 pb-3 text-xs leading-5 text-white/70">{`${t.noWeb} ${t.computerOnly}`}</p>
      {/* Always visible, so a person looking for reminders finds it; greyed out until the Calendar is on. */}
      <div className={form.calendarOn ? '' : 'opacity-50'}>
        <Toggle name={t.writeTitle} note={form.calendarOn ? t.writeText : `${t.writeNeedsCalendar} ${t.writeText}`}>
          <Switch
            checked={form.calendarWriteOn}
            disabled={!form.calendarOn}
            onChange={(on) => toggle('calendarWriteOn', on)}
          />
        </Toggle>
      </div>
      <Toggle name={r.title} note={r.text}>
        <Switch checked={form.remindersOn} onChange={(on) => toggle('remindersOn', on)} />
      </Toggle>
      <p className="px-4 pb-3 text-xs leading-5 text-white/70">{r.noWeb}</p>
      <Toggle name={texts.birthdays.title} note={texts.birthdays.text}>
        <Switch checked={form.birthdaysOn} onChange={(on) => toggle('birthdaysOn', on)} />
      </Toggle>
      {form.calendarOn && online && <p className="px-4 py-3 text-xs leading-5 text-amber-100/80">{t.online}</p>}
      {form.calendarOn && adHoc && (
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2 px-4 py-3 text-xs leading-5 text-amber-100/80">
          <p className="min-w-0 flex-1">{t.adHoc}</p>
          <button
            type="button"
            className="min-h-9 py-1 text-sm press rounded-full bg-white/10 px-3 text-white"
            onClick={() => void window.lume.calendarPermission?.openSettings()}
          >
            {t.openSystem}
          </button>
        </div>
      )}
    </SettingsGroup>
  )
}

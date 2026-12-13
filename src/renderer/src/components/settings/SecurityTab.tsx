import { useEffect, useState } from 'react'
import { LOCK_MINUTES } from '../../../../shared/limits'
import { useLanguage } from '../../language'
import { Select } from '../common/Select'
import { SettingRow } from './SettingRow'
import { SettingsGroup } from './SettingsGroup'
import { Switch } from './Switch'
import { TabPanel } from './TabPanel'
import { Toggle } from './Toggle'
import { useSettingsForm } from './settingsState'

/**
 * The «Security» tab: the lock of the window with Touch ID, when it closes by itself, and a button
 * to lock now. Only in the computer's window, on a Mac that has Touch ID. With no props.
 *
 * @returns the panel of the tab
 */
export function SecurityTab() {
  const { form, set } = useSettingsForm()
  const t = useLanguage().testi.lock.settings
  const lock = window.lume.lock
  const [available, setAvailable] = useState<boolean | null>(null)

  useEffect(() => {
    void lock?.state().then((state) => setAvailable(state.available))
  }, [lock])

  if (!lock) return null
  return (
    <TabPanel id="sicurezza">
      <SettingsGroup>
        <Toggle name={t.title} note={available === false ? t.unavailable : t.note}>
          <Switch checked={form.lockOn} disabled={available !== true} onChange={(on) => set('lockOn', on)} />
        </Toggle>
        {form.lockOn && (
          <>
            <SettingRow name={t.after} note={t.afterNote}>
              <Select
                value={String(form.lockMinutes)}
                onChange={(value) => set('lockMinutes', Number(value))}
                options={LOCK_MINUTES.map((minutes): [string, string] => [
                  String(minutes),
                  minutes === 0 ? t.atStart : t.minutes(minutes)
                ])}
              />
            </SettingRow>
            <Toggle name={t.sleep} note={t.sleepNote}>
              <Switch checked={form.lockOnSleep} onChange={(on) => set('lockOnSleep', on)} />
            </Toggle>
          </>
        )}
        {available && (
          <SettingRow name={t.now} note={t.nowNote}>
            <button type="button" className="btn btn-outline" onClick={() => void lock.lockNow()}>
              {t.now}
            </button>
          </SettingRow>
        )}
      </SettingsGroup>
    </TabPanel>
  )
}

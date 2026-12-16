import { useEffect, useState } from 'react'
import { LOCK_MINUTES } from '../../../../shared/limits'
import { useLanguage } from '../../language'
import { Select } from '../common/Select'
import { SettingRow } from './SettingRow'
import { EncryptionBlock } from './EncryptionBlock'
import { SettingsBlock } from './SettingsBlock'
import { SettingsGroup } from './SettingsGroup'
import { Switch } from './Switch'
import { TabPanel } from './TabPanel'
import { Toggle } from './Toggle'
import { useSettingsForm } from './settingsState'

/**
 * The «Security» tab: the lock of the window with Touch ID (only in the computer's window, on a Mac
 * that has it) and the encryption of the chats. With no props.
 *
 * @returns the panel of the tab
 */
export function SecurityTab() {
  const { form, set, toggle } = useSettingsForm()
  const words = useLanguage().testi
  const t = words.lock.settings
  const lock = window.lume.lock
  const [available, setAvailable] = useState<boolean | null>(null)

  useEffect(() => {
    void lock?.state().then((state) => setAvailable(state.available))
  }, [lock])

  return (
    <TabPanel id="sicurezza">
      {lock && (
        <SettingsGroup title={words.impostazioni.titoli.blocco}>
          <Toggle name={t.title} note={available === false ? t.unavailable : t.note}>
            <Switch checked={form.lockOn} disabled={available !== true} onChange={(on) => toggle('lockOn', on)} />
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
                <Switch checked={form.lockOnSleep} onChange={(on) => toggle('lockOnSleep', on)} />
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
      )}
      <SettingsBlock title={words.impostazioni.titoli.cifratura}>
        <EncryptionBlock />
      </SettingsBlock>
    </TabPanel>
  )
}

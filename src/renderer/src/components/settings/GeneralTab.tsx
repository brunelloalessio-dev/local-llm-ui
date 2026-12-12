import { LINGUE, TESTI, type SceltaLingua } from '../../../../shared/lingue/index'
import { Select } from '../common/Select'
import { SettingsGroup } from './SettingsGroup'
import { Toggle } from './Toggle'
import { TabPanel } from './TabPanel'
import { SettingRow } from './SettingRow'
import { useLanguage } from '../../language'
import { isOnServer, useSettingsForm, useSettingsHost } from './settingsState'
import { Switch } from './Switch'
import { CalendarSetting } from './CalendarSetting'
import { CalendarFeedSetting } from './CalendarFeedSetting'
import { TelegramSetting } from './TelegramSetting'
import { CodeRunSetting } from './CodeRunSetting'
import { FilesWriteSetting } from './FilesWriteSetting'
import { LinkRow } from './LinkRow'
import { QuickShortcutRow } from './QuickShortcutRow'
import { MacServiceRow } from './MacServiceRow'
import { AppearanceSettings } from './AppearanceSettings'

/**
 * The "general" tab: language, opening at login, reasoning, daily digest, checklist and what is new.
 * With no props.
 *
 * @returns the panel of the tab
 */
export function GeneralTab() {
  const { form, set } = useSettingsForm()
  const { saved, onCheckSetup, onNews } = useSettingsHost()
  const { testi: all } = useLanguage()
  const onServer = isOnServer()
  // The digest is an automation: from another device it changes only when the code is on.
  const digestLocked = !onServer && !saved.richiediCodice
  const t = all.impostazioni
  return (
    <TabPanel id="generali">
      <SettingsGroup>
        {/* First, and named in two languages: someone who does not read Italian has to find it. */}
        <SettingRow name="Lingua · Language" note={all.lingua.spiegazione}>
          <Select
            value={form.lingua}
            onChange={(id) => set('lingua', id as SceltaLingua)}
            options={[
              ['auto', all.lingua.automatica],
              ...LINGUE.map((code): [string, string] => [code, TESTI[code].nome])
            ]}
          />
        </SettingRow>
        {onServer && (
          <Toggle name={t.avvio.nome} note={t.avvio.nota}>
            <Switch checked={Boolean(form.apriAllAvvio)} onChange={(on) => set('apriAllAvvio', on)} />
          </Toggle>
        )}
        {onServer && <QuickShortcutRow />}
        {onServer && /Mac/.test(navigator.platform) && <MacServiceRow />}
        <Toggle name={t.ragiona.nome} note={t.ragiona.nota}>
          <Switch checked={form.think} onChange={(on) => set('think', on)} />
        </Toggle>
      </SettingsGroup>
      <AppearanceSettings />
      <SettingsGroup>
        <Toggle name={t.digest.nome} note={t.digest.nota}>
          <Switch
            disabled={digestLocked}
            checked={Boolean(form.digestOra)}
            onChange={(on) => set('digestOra', on ? '07:30' : '')}
          />
        </Toggle>
        {form.digestOra && (
          <SettingRow name={t.digest.aCheOra}>
            <input
              type="time"
              value={form.digestOra}
              disabled={digestLocked}
              aria-label={t.digest.ora}
              onChange={(event) => event.target.value && set('digestOra', event.target.value)}
              className="field w-32"
            />
          </SettingRow>
        )}
        {digestLocked && <p className="px-4 py-3 text-xs leading-5 text-amber-100/80">{t.digest.chiuso}</p>}
      </SettingsGroup>
      {onServer && (/Mac/.test(navigator.platform) ? <CalendarSetting /> : <CalendarFeedSetting />)}
      {onServer && <CodeRunSetting />}
      {onServer && <FilesWriteSetting />}
      {onServer && <TelegramSetting />}
      {onCheckSetup && (
        <SettingsGroup>
          <LinkRow name={t.controlla.nome} note={t.controlla.nota} onClick={onCheckSetup} />
        </SettingsGroup>
      )}
      <SettingsGroup>
        <LinkRow name={all.news.rowName} note={all.news.rowNote} onClick={onNews} />
      </SettingsGroup>
    </TabPanel>
  )
}

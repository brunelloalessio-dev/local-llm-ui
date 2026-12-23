import { LINGUE, TESTI, type SceltaLingua } from '../../../../shared/lingue/index'
import { Select } from '../common/Select'
import { SettingsGroup } from './SettingsGroup'
import { Toggle } from './Toggle'
import { TabPanel } from './TabPanel'
import { SettingRow } from './SettingRow'
import { useLanguage } from '../../language'
import { setTriesShown, useTriesShown } from '../onboarding/triesShown'
import { isOnServer, useMayChange, useSettingsForm, useSettingsHost } from './settingsState'
import { Switch } from './Switch'
import { LinkRow } from './LinkRow'
import { QuickShortcutRow } from './QuickShortcutRow'
import { MacServiceRow } from './MacServiceRow'
import { AppearanceSettings } from './AppearanceSettings'
import { VoiceRow } from './VoiceRow'
import { WhisperRow } from './WhisperRow'

/**
 * The "general" tab: language, opening at login, reasoning, daily digest, how Fioca looks on this device, checklist and what is new.
 * With no props.
 *
 * @returns the panel of the tab
 */
export function GeneralTab() {
  const { form, set, toggle } = useSettingsForm()
  const { saved, onCheckSetup, onNews, onTries } = useSettingsHost()
  const triesShown = useTriesShown()
  const { testi: all } = useLanguage()
  const onServer = isOnServer()
  const services = useMayChange('services')
  // The digest is an automation: from another device it changes only when the code is on.
  const digestLocked = !onServer && !saved.richiediCodice
  const t = all.impostazioni
  return (
    <TabPanel id="generali">
      <SettingsGroup title={t.titoli.lingua}>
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
        {services && (
          <Toggle name={t.avvio.nome} note={t.avvio.nota}>
            <Switch checked={Boolean(form.apriAllAvvio)} onChange={(on) => toggle('apriAllAvvio', on)} />
          </Toggle>
        )}
        {onServer && <QuickShortcutRow />}
        {onServer && /Mac/.test(navigator.platform) && <MacServiceRow />}
        <Toggle name={t.ragiona.nome} note={t.ragiona.nota}>
          <Switch checked={form.think} onChange={(on) => toggle('think', on)} />
        </Toggle>
        {onServer && <VoiceRow />}
        {onServer && <WhisperRow />}
      </SettingsGroup>
      <SettingsGroup title={t.titoli.mattino}>
        <Toggle name={t.digest.nome} note={t.digest.nota}>
          <Switch
            disabled={digestLocked}
            checked={Boolean(form.digestOra)}
            onChange={(on) => toggle('digestOra', on ? '07:30' : '')}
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
        {services && (
          <Toggle name={t.caricatore.nome} note={t.caricatore.nota}>
            <Switch checked={form.waitForCharger} onChange={(on) => toggle('waitForCharger', on)} />
          </Toggle>
        )}
        {digestLocked && <p className="px-4 py-3 text-xs leading-5 text-amber-100/80">{t.digest.chiuso}</p>}
      </SettingsGroup>
      <SettingsGroup title={t.titoli.primiPassi}>
        {/* Of this device and at once: it does not wait for «Save». */}
        <Toggle name={t.prove.nome} note={t.prove.nota}>
          <Switch checked={triesShown} onChange={setTriesShown} />
        </Toggle>
        <LinkRow name={t.prove.apri} note={t.prove.apriNota} onClick={onTries} />
      </SettingsGroup>
      <AppearanceSettings />
      <SettingsGroup title={t.titoli.novita}>
        {onCheckSetup && <LinkRow name={t.controlla.nome} note={t.controlla.nota} onClick={onCheckSetup} />}
        <LinkRow name={all.news.rowName} note={all.news.rowNote} onClick={onNews} />
      </SettingsGroup>
    </TabPanel>
  )
}

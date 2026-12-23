import { useLanguage } from '../../language'
import { AutoCopy } from './AutoCopy'
import { BackupCopy } from './BackupCopy'
import { LocalCopies } from './LocalCopies'
import { DataCare } from './DataCare'
import { ChatImport } from './ChatImport'
import { DataExport } from './DataExport'
import { ErrorLog } from './ErrorLog'
import { HealthBlock } from './HealthBlock'
import { UsageStats } from './UsageStats'
import { YearOpen } from './YearOpen'
import { SettingRow } from './SettingRow'
import { SettingsBlock } from './SettingsBlock'
import { SettingsGroup } from './SettingsGroup'
import { Switch } from './Switch'
import { Toggle } from './Toggle'
import { isOnServer, useSettingsForm } from './settingsState'
import { TabPanel } from './TabPanel'

/**
 * The "data" tab: how many days chats are kept, copies, export, and the health and error log.
 * With no props.
 *
 * @returns the panel of the tab
 */
export function DataTab() {
  const { form, set, toggle } = useSettingsForm()
  const t = useLanguage().testi.impostazioni
  const onServer = isOnServer()

  return (
    <TabPanel id="dati">
      <SettingsGroup title={t.titoli.conservazione}>
        <SettingRow
          name={t.dati.giorni}
          note={onServer ? t.dati.giorniNota : `${t.dati.giorniNota} ${t.dati.giorniSulComputer}`}
        >
          <input
            type="number"
            min={0}
            max={365}
            aria-label={t.dati.giorni}
            disabled={!onServer}
            value={form.retentionDays}
            onChange={(event) => set('retentionDays', Number(event.target.value))}
            className="field w-20"
          />
        </SettingRow>
        {onServer && window.lume.meetings && (
          <Toggle name={t.dati.tieniVocali} note={t.dati.tieniVocaliNota}>
            <Switch checked={form.keepVoiceNotes} onChange={(on) => toggle('keepVoiceNotes', on)} />
          </Toggle>
        )}
      </SettingsGroup>
      <SettingsBlock title={t.titoli.copie}>
        <div className="space-y-3">
          <BackupCopy />
          <AutoCopy />
          <LocalCopies />
        </div>
      </SettingsBlock>
      <SettingsBlock title={t.titoli.esporta}>
        <div className="space-y-3">
          <DataExport />
          <ChatImport />
          <DataCare />
        </div>
      </SettingsBlock>
      <SettingsGroup title={t.titoli.stato}>
        <HealthBlock />
        <UsageStats />
        <YearOpen />
        <ErrorLog />
      </SettingsGroup>
    </TabPanel>
  )
}

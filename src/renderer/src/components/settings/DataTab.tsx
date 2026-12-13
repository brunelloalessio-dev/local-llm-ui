import { useLanguage } from '../../language'
import { AutoCopy } from './AutoCopy'
import { BackupCopy } from './BackupCopy'
import { LocalCopies } from './LocalCopies'
import { DataCare } from './DataCare'
import { DataExport } from './DataExport'
import { EncryptionBlock } from './EncryptionBlock'
import { ErrorLog } from './ErrorLog'
import { HealthBlock } from './HealthBlock'
import { UsageStats } from './UsageStats'
import { SettingRow } from './SettingRow'
import { SettingsGroup } from './SettingsGroup'
import { isOnServer, useSettingsForm } from './settingsState'
import { TabPanel } from './TabPanel'

/**
 * The "data" tab: how many days chats are kept, their encryption, and downloading or restoring a copy.
 * With no props.
 *
 * @returns the panel of the tab
 */
export function DataTab() {
  const { form, set } = useSettingsForm()
  const t = useLanguage().testi.impostazioni
  const onServer = isOnServer()

  return (
    <TabPanel id="dati">
      <SettingsGroup>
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
      </SettingsGroup>
      <EncryptionBlock />
      <BackupCopy />
      <AutoCopy />
      <LocalCopies />
      <DataExport />
      <DataCare />
      <SettingsGroup>
        <HealthBlock />
        <UsageStats />
        <ErrorLog />
      </SettingsGroup>
    </TabPanel>
  )
}

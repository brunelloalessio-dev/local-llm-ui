import { useRef, useState } from 'react'
import type { Testi } from '../../../../shared/lingue/index'
import type { PersistedState, Settings } from '../../../../shared/types'
import { SettingsGroup } from './SettingsGroup'
import { missingChatsMessage } from './missingChats'
import { TabPanel } from './TabPanel'
import { SettingRow } from './SettingRow'
import type { SettingsTab, SetSetting } from './tabs'

/**
 * The "data" tab: how many days chats are kept, and downloading or restoring a copy.
 *
 * @param props.tab tab open now
 * @param props.form settings being edited
 * @param props.set changes one setting in the form
 * @param props.t Settings texts
 * @param props.onServer true in the window of the computer that acts as server
 * @param props.onImported called with the new state after a copy is restored
 * @returns the panel of the tab
 */
export function DataTab({
  tab,
  form,
  set,
  t,
  onServer,
  onImported
}: {
  tab: SettingsTab
  form: Settings
  set: SetSetting
  t: Testi['impostazioni']
  onServer: boolean
  onImported: (state: PersistedState) => void
}) {
  const [backupError, setBackupError] = useState('')
  const [backupDone, setBackupDone] = useState('')
  const fileInput = useRef<HTMLInputElement>(null)

  /**
   * Saves a copy of all the chats to a file. A save dialog closed by the user says nothing.
   */
  async function downloadBackup() {
    setBackupError('')
    setBackupDone('')
    try {
      const file = await window.lume.leggiArchivio()
      const result = await window.lume.salvaFile('lume-archivio', JSON.stringify(file, null, 2))
      if (result.canceled) return
      setBackupDone(result.path ? t.dati.salvata : t.dati.pronta)
    } catch (error) {
      setBackupError(error instanceof Error ? error.message : t.dati.nonCopia)
    }
  }

  /**
   * Restores a copy after asking for confirmation, then says which chats did not come back.
   *
   * @param file the JSON file picked by the user
   */
  async function restoreBackup(file: File) {
    setBackupError('')
    setBackupDone('')
    let parsed: unknown
    try {
      parsed = JSON.parse(await file.text())
    } catch {
      setBackupError(t.dati.illeggibile)
      return
    }
    if (!window.confirm(t.dati.conferma)) return
    try {
      const result = await window.lume.importaArchivio(parsed)
      if (!result.ok) {
        setBackupError(result.errore || t.dati.nonRimessa)
        return
      }
      const missing = missingChatsMessage(result.scartate || 0, result.scadute || 0, form.retentionDays, t.dati)
      if (missing) window.alert(missing)
      onImported(result.state)
    } catch (error) {
      setBackupError(error instanceof Error ? error.message : t.dati.nonRimessa)
    }
  }

  return (
    <TabPanel id="dati" selected={tab}>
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
      <SettingsGroup>
        <div className="px-4 py-3">
          <span className="block">{t.dati.copia}</span>
          <p className="mb-2 text-xs leading-5 text-white/45">
            {t.dati.copiaNota}
            {onServer ? '' : ` ${t.dati.rimettiSulComputer}`}
          </p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => void downloadBackup()}
              className="rounded-full border border-white/15 px-3 py-1.5 text-xs hover:bg-white/10"
            >
              {t.dati.scarica}
            </button>
            {onServer && (
              <button
                type="button"
                onClick={() => fileInput.current?.click()}
                className="rounded-full border border-white/15 px-3 py-1.5 text-xs hover:bg-white/10"
              >
                {t.dati.rimetti}
              </button>
            )}
            <input
              ref={fileInput}
              type="file"
              accept="application/json,.json"
              className="hidden"
              onChange={(event) => {
                const picked = event.target.files?.[0]
                // Cleared so that picking the same file again fires the change.
                event.target.value = ''
                if (picked) void restoreBackup(picked)
              }}
            />
          </div>
          {backupDone && <p className="mt-1 text-xs text-white/55">{backupDone}</p>}
          {backupError && <p className="mt-1 text-xs text-red-300">{backupError}</p>}
        </div>
      </SettingsGroup>
    </TabPanel>
  )
}

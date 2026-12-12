import { useRef, useState } from 'react'
import { useLanguage } from '../../language'
import { downloadBackup, restoreBackup } from './chatBackup'
import { SettingsGroup } from './SettingsGroup'
import { isOnServer, useSettingsForm, useSettingsHost } from './settingsState'

/**
 * Downloading or restoring a copy of the chats. Restoring is only offered on the computer
 * that holds them. No props: it reads the settings form.
 *
 * @returns the block
 */
export function BackupCopy() {
  const { form } = useSettingsForm()
  const { onImported } = useSettingsHost()
  const labels = useLanguage().testi.impostazioni.dati
  const onServer = isOnServer()
  const [backupError, setBackupError] = useState('')
  const [backupDone, setBackupDone] = useState('')
  const fileInput = useRef<HTMLInputElement>(null)
  const notice = { setDone: setBackupDone, setError: setBackupError }

  return (
    <SettingsGroup>
      <div className="px-4 py-3">
        <span className="block">{labels.copia}</span>
        <p className="mb-2 text-xs leading-5 text-white/50">
          {labels.copiaNota}
          {onServer ? '' : ` ${labels.rimettiSulComputer}`}
        </p>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => void downloadBackup(labels, notice)} className="btn btn-outline">
            {labels.scarica}
          </button>
          {onServer && (
            <button type="button" onClick={() => fileInput.current?.click()} className="btn btn-outline">
              {labels.rimetti}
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
              if (picked) void restoreBackup(picked, labels, form.retentionDays, onImported, notice)
            }}
          />
        </div>
        {backupDone && <p className="mt-1 text-xs text-white/60">{backupDone}</p>}
        {backupError && <p className="mt-1 text-xs text-red-300">{backupError}</p>}
      </div>
    </SettingsGroup>
  )
}

import { useEffect, useState } from 'react'
import type { AutoCopyStatus } from '../../../../shared/types'
import { useLanguage } from '../../language'
import { SettingsGroup } from './SettingsGroup'
import { isOnServer, useSettingsForm, useSettingsHost } from './settingsState'

/** Buttons of the block, all alike. */
const BUTTON = 'rounded-full border border-white/15 px-3 py-1.5 text-xs hover:bg-white/10'

/**
 * The weekly copy of the chats: the folder chosen, when the last copy was made, and why it
 * failed if it did. Only the computer that holds the chats chooses it. No props: it reads the
 * settings form.
 *
 * @returns the block
 */
export function AutoCopy() {
  const { form, set } = useSettingsForm()
  const { saved } = useSettingsHost()
  const { lingua, testi } = useLanguage()
  const labels = testi.impostazioni.dati
  const onServer = isOnServer()
  const [noIcloud, setNoIcloud] = useState(false)
  const [status, setStatus] = useState<AutoCopyStatus>({ last: null, error: '' })

  // Read again when the saved folder changes: saving a new one makes the first copy.
  useEffect(() => {
    if (onServer) void window.lume.autoCopyStatus().then(setStatus)
  }, [onServer, saved.autoCopyFolder])

  const folder = form.autoCopyFolder
  const problem = status.error === 'missing' ? labels.automaticaMancaCartella : labels.automaticaNonScrive
  const when = status.last
    ? labels.automaticaUltima(new Date(status.last).toLocaleDateString(lingua, { day: 'numeric', month: 'long' }))
    : labels.automaticaNessuna

  return (
    <SettingsGroup>
      <div className="px-4 py-3">
        <span className="block">{labels.automatica}</span>
        <p className="mb-2 text-xs leading-5 text-white/45">
          {labels.automaticaNota}
          {onServer ? '' : ` ${labels.automaticaSulComputer}`}
        </p>
        {onServer && (
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              className={BUTTON}
              onClick={() => void window.lume.pickCopyFolder().then((path) => path && set('autoCopyFolder', path))}
            >
              {folder ? labels.automaticaCambia : labels.automaticaScegli}
            </button>
            {/Mac/.test(navigator.platform) && (
              <button
                type="button"
                className={BUTTON}
                onClick={() =>
                  void window.lume.icloudCopyFolder().then((path) => {
                    setNoIcloud(!path)
                    if (path) set('autoCopyFolder', path)
                  })
                }
              >
                {labels.automaticaIcloud}
              </button>
            )}
            {folder && (
              <button type="button" className={BUTTON} onClick={() => set('autoCopyFolder', '')}>
                {labels.automaticaTogli}
              </button>
            )}
          </div>
        )}
        {noIcloud && <p className="mt-2 text-xs text-red-300">{labels.automaticaIcloudNo}</p>}
        {onServer && folder.includes('com~apple~CloudDocs') && (
          <p className="mt-2 text-xs text-white/55">{labels.automaticaIcloudAvviso}</p>
        )}
        {onServer && folder && <p className="mt-2 break-all text-xs text-white/55">{labels.automaticaIn(folder)}</p>}
        {onServer && folder && folder === saved.autoCopyFolder && (
          <p className={`mt-1 text-xs ${status.error ? 'text-red-300' : 'text-white/55'}`}>
            {status.error ? problem : when}
          </p>
        )}
      </div>
    </SettingsGroup>
  )
}

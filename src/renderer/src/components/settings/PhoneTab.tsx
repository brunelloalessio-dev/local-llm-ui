import { useEffect, useState } from 'react'
import type { RemoteInfo } from '../../../../shared/types'
import { SettingsQr } from '../phone/SettingsQr'
import { SettingsGroup } from './SettingsGroup'
import { Toggle } from './Toggle'
import { TabPanel } from './TabPanel'
import { useLanguage } from '../../language'
import { isOnServer, useSettingsForm, useSettingsHost } from './settingsState'
import { PeersSetting } from './PeersSetting'
import { SettingsBlock } from './SettingsBlock'
import { Switch } from './Switch'

/**
 * The "phone" tab: who can reach this computer, the link with the code and the QR.
 * With no props: it asks the computer for its network addresses on its own.
 *
 * @returns the panel of the tab
 */
export function PhoneTab() {
  const { form, toggle } = useSettingsForm()
  const initial = useSettingsHost().saved
  const t = useLanguage().testi.impostazioni
  const onServer = isOnServer()
  const [link, setLink] = useState('')
  const [network, setNetwork] = useState<RemoteInfo | null>(null)
  const [networkError, setNetworkError] = useState('')
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    if (!onServer || !window.lume.remoteInfo) return
    void window.lume.remoteInfo().then((info) => {
      setNetwork(info)
      setLink(initial.richiediCodice ? info.lanLink || '' : '')
      setNetworkError(info.errore || '')
    })
  }, [onServer, initial.richiediCodice])

  return (
    <TabPanel id="telefono">
      {networkError && <p className="px-1 text-xs leading-5 text-red-300">{networkError}</p>}
      <SettingsGroup title={t.titoli.accesso}>
        <Toggle name={t.rete.soloQui}>
          <Switch checked={Boolean(form.soloMac)} onChange={(on) => toggle('soloMac', on)} />
        </Toggle>
        <Toggle name={t.rete.codice}>
          <Switch checked={Boolean(form.richiediCodice)} onChange={(on) => toggle('richiediCodice', on)} />
        </Toggle>
      </SettingsGroup>
      <div data-block="" className="space-y-2 px-1">
        {form.soloMac ? (
          <p className="text-xs leading-5 text-white/70">{t.rete.chiusa}</p>
        ) : form.richiediCodice ? (
          link ? (
            <div className="space-y-1">
              <input
                readOnly
                value={link}
                aria-label={t.rete.link}
                className="field"
                spellCheck={false}
                onFocus={(event) => event.target.select()}
              />
              <button
                type="button"
                className="min-h-9 py-1 text-sm text-white underline decoration-white/20 underline-offset-2"
                onClick={() => {
                  void navigator.clipboard.writeText(link).then(
                    () => setCopied(true),
                    () => setCopied(false)
                  )
                }}
              >
                {copied ? t.rete.copiato : t.rete.copia}
              </button>
            </div>
          ) : (
            <p className="text-xs leading-5 text-white/70">
              {onServer ? (initial.richiediCodice ? t.rete.senzaRete : t.rete.primaSalva) : t.rete.linkSulComputer}
            </p>
          )
        ) : (
          <p className="text-xs leading-5 text-white/70">{t.rete.aperta}</p>
        )}
        {/* Only for what is already saved: before saving, the QR would lead where nobody can get in yet. */}
        {!form.soloMac && !initial.soloMac && Boolean(form.richiediCodice) === Boolean(initial.richiediCodice) && (
          <SettingsQr access={initial.richiediCodice ? 'codice' : 'aperta'} network={network} />
        )}
      </div>
      {onServer && (
        <SettingsBlock title={t.titoli.altriComputer}>
          <PeersSetting />
        </SettingsBlock>
      )}
    </TabPanel>
  )
}

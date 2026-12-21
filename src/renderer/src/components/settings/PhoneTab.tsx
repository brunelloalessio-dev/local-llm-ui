import { useEffect, useState } from 'react'
import type { RemoteInfo } from '../../../../shared/types'
import { SettingsQr } from '../phone/SettingsQr'
import { SettingsGroup } from './SettingsGroup'
import { Toggle } from './Toggle'
import { TabPanel } from './TabPanel'
import { useLanguage } from '../../language'
import { isOnServer, useSettingsForm, useSettingsHost } from './settingsState'
import { DevicesPanel } from './DevicesPanel'
import { PairedServerSetting } from './PairedServerSetting'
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
  const withCode = Boolean(initial.richiediCodice)
  /** What the computer said about its network, and whether the code was on when it said it. */
  const [network, setNetwork] = useState<{ info: RemoteInfo; withCode: boolean } | null>(null)
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    if (!onServer || !window.lume.remoteInfo) return
    // A failed question still settles the tab: it then says that no address was found.
    void window.lume
      .remoteInfo()
      .then((info) => setNetwork({ info, withCode }))
      .catch(() => setNetwork({ info: { role: 'host', lanLink: null }, withCode }))
  }, [onServer, withCode])

  // ! The switches save at once: until the computer answers again, what it said belongs to the old choice.
  // The phone never asks: it has no network of its own to tell.
  const settled = Boolean(form.richiediCodice) === withCode && (!onServer || network?.withCode === withCode)
  const link = settled && withCode ? network?.info.lanLink || '' : ''
  const networkError = network?.info.errore || ''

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
          ) : !onServer ? (
            <p className="text-xs leading-5 text-white/70">{t.rete.linkSulComputer}</p>
          ) : (
            // While the switch is being saved nothing is said: a passing «no address» would be wrong.
            settled && <p className="text-xs leading-5 text-white/70">{t.rete.senzaRete}</p>
          )
        ) : (
          <p className="text-xs leading-5 text-white/70">{t.rete.aperta}</p>
        )}
        {/* Only for what is already saved: before that, the QR would lead where nobody can get in yet. */}
        {!form.soloMac && !initial.soloMac && settled && (
          <SettingsQr access={withCode ? 'codice' : 'aperta'} network={network?.info ?? null} />
        )}
      </div>
      {onServer && (
        <SettingsBlock title={t.titoli.altriComputer}>
          <PeersSetting />
        </SettingsBlock>
      )}
      {window.lume.devices && <DevicesPanel />}
      <PairedServerSetting />
    </TabPanel>
  )
}

import { useState } from 'react'
import { PEERS_MAX } from '../../../../shared/limits'
import { normalizePeers, peerAddress } from '../../../../shared/peers'
import { useLanguage } from '../../language'
import { Field } from './Field'
import { SettingsGroup } from './SettingsGroup'
import { useSettingsForm } from './settingsState'

/**
 * The list of other computers with Fioca at home, in the phone tab of the computer: each with a «Remove»,
 * and a small form to add one. It edits the settings form, so «Save» keeps it. No props.
 *
 * @returns the group
 */
export function PeersSetting() {
  const { form, set } = useSettingsForm()
  const t = useLanguage().testi.peers.settings
  const [name, setName] = useState('')
  const [address, setAddress] = useState('')
  const [problem, setProblem] = useState('')
  const peers = form.peers ?? []

  /** Adds the typed computer if its address is one of the house. */
  const add = () => {
    const clean = peerAddress(address)
    if (!clean) return setProblem(t.badAddress)
    if (peers.length >= PEERS_MAX) return setProblem(t.full(PEERS_MAX))
    set('peers', normalizePeers([...peers, { name, address: clean }]))
    setName('')
    setAddress('')
    setProblem('')
  }

  return (
    <SettingsGroup>
      <Field label={t.title} hint={t.note}>
        <ul className="mb-3 space-y-1">
          {peers.map((peer) => (
            <li key={peer.address} className="flex items-center justify-between gap-3 text-sm">
              <span className="min-w-0 truncate">
                {peer.name} <span className="text-white/70">· {peer.address}</span>
              </span>
              <button
                type="button"
                className="btn btn-ghost"
                onClick={() =>
                  set(
                    'peers',
                    peers.filter((item) => item.address !== peer.address)
                  )
                }
              >
                {t.remove}
              </button>
            </li>
          ))}
        </ul>
        <div className="flex flex-wrap gap-2">
          <input
            value={name}
            onChange={(event) => setName(event.target.value)}
            aria-label={t.nameLabel}
            placeholder={t.namePlaceholder}
            className="field w-36"
          />
          <input
            value={address}
            onChange={(event) => setAddress(event.target.value)}
            aria-label={t.addressLabel}
            placeholder={t.addressPlaceholder}
            spellCheck={false}
            autoCapitalize="none"
            className="field min-w-0 flex-1"
          />
          <button type="button" className="btn btn-outline" onClick={add}>
            {t.add}
          </button>
        </div>
        {problem && <p className="mt-2 text-xs text-red-300">{problem}</p>}
      </Field>
    </SettingsGroup>
  )
}

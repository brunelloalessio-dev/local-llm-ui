import { useEffect, useState } from 'react'
import type { TailscaleInfo } from '../../../../shared/tailscale'
import { SettingRow } from './SettingRow'
import { Switch } from './Switch'
import { TailscaleNotes } from './TailscaleNotes'
import { useLanguage } from '../../language'

/**
 * The switch that gives Fioca an https address through Tailscale. Only the computer shows it, with no props.
 * It acts at once, like the Services row: it runs a command, it does not wait for «Salva». While the command
 * runs the switch is locked, because two `serve` at once would fight.
 *
 * @returns the row, with what is missing or the address when it works
 */
export function TailscaleRow() {
  const t = useLanguage().testi.impostazioni.tailscale
  const [info, setInfo] = useState<TailscaleInfo | null>(null)
  const [busy, setBusy] = useState(false)
  useEffect(() => {
    void window.lume.tailscaleState().then(setInfo)
  }, [])
  if (!info) return null
  const toggle = (on: boolean): void => {
    setBusy(true)
    void window.lume
      .setTailscale(on)
      .then(setInfo)
      .catch(() => setInfo({ ...info, error: t.nonRisponde }))
      .finally(() => setBusy(false))
  }
  return (
    <div>
      <SettingRow name={t.nome} note={t.nota}>
        <Switch
          checked={info.kind === 'on'}
          disabled={busy || (info.kind !== 'ready' && info.kind !== 'on')}
          onChange={toggle}
        />
      </SettingRow>
      <TailscaleNotes info={info} />
    </div>
  )
}

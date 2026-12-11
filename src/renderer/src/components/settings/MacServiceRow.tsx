import { useEffect, useState } from 'react'
import { SettingRow } from './SettingRow'
import { Switch } from './Switch'
import { useLanguage } from '../../language'

/**
 * The switch that puts «Chiedi a Fioca» in the Services menu of macOS. Mac only, with no props.
 * The change is immediate: it does not wait for «Salva», because it writes a file, not a setting.
 *
 * @returns the row with its switch
 */
export function MacServiceRow() {
  const { testi } = useLanguage()
  const t = testi.impostazioni.servizio
  const [on, setOn] = useState(false)
  useEffect(() => {
    void window.lume.macServiceState().then(setOn)
  }, [])
  return (
    <SettingRow name={t.nome} note={t.nota}>
      <Switch checked={on} onChange={(next) => void window.lume.setMacService(next).then(setOn)} />
    </SettingRow>
  )
}

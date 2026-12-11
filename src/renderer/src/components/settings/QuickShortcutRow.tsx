import { Select } from '../common/Select'
import { SettingRow } from './SettingRow'
import { useLanguage } from '../../language'
import { useSettingsForm } from './settingsState'
import { QUICK_SHORTCUTS, isQuickShortcut, quickKeysLabel } from '../../../../shared/quickShortcut'

/**
 * The row to choose the keys of the quick window, among a few fixed ones or none. With no props.
 *
 * @returns the row with its menu
 */
export function QuickShortcutRow() {
  const { form, set } = useSettingsForm()
  const { testi } = useLanguage()
  const t = testi.impostazioni.scorciatoia
  const mac = /Mac/.test(navigator.platform)
  return (
    <SettingRow name={t.nome} note={t.nota}>
      <Select
        value={form.quickShortcut}
        onChange={(id) => isQuickShortcut(id) && set('quickShortcut', id)}
        options={QUICK_SHORTCUTS.map((id): [string, string] => [id, quickKeysLabel(id, mac) || t.nessuna])}
      />
    </SettingRow>
  )
}

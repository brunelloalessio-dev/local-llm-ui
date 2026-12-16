import { useLanguage } from '../../language'
import { SettingsGroup } from './SettingsGroup'
import { Switch } from './Switch'
import { Toggle } from './Toggle'
import { useSettingsForm } from './settingsState'

/**
 * The switch for the changes to files the model may propose (off to begin with). No props: it
 * edits the settings form. ! Shown only on the computer that acts as server, where the files are.
 *
 * @returns the group with the switch and its note
 */
export function FilesWriteSetting() {
  const { form, toggle } = useSettingsForm()
  const t = useLanguage().testi.patch.settings
  return (
    <SettingsGroup>
      <Toggle name={t.title} note={t.text}>
        <Switch checked={form.filesWriteOn} onChange={(on) => toggle('filesWriteOn', on)} />
      </Toggle>
    </SettingsGroup>
  )
}

import { useLanguage } from '../../language'
import { SettingsGroup } from './SettingsGroup'
import { Switch } from './Switch'
import { Toggle } from './Toggle'
import { useSettingsForm } from './settingsState'

/**
 * The switch for the small Python programs the model may propose (off to begin with). No props: it
 * edits the settings form. ! Shown only on the computer that acts as server, where they would run.
 *
 * @returns the group with the switch and its note
 */
export function CodeRunSetting() {
  const { form, toggle } = useSettingsForm()
  const t = useLanguage().testi.code.settings
  return (
    <SettingsGroup>
      <Toggle name={t.title} note={t.text}>
        <Switch checked={form.codeRunOn} onChange={(on) => toggle('codeRunOn', on)} />
      </Toggle>
    </SettingsGroup>
  )
}

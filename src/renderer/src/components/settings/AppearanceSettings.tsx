import { Select } from '../common/Select'
import { SettingsGroup } from './SettingsGroup'
import { SettingRow } from './SettingRow'
import { useLanguage } from '../../language'
import { useAppearance } from '../../appearance'
import type { MotionChoice, TextSize, ThemeChoice } from '../../../../shared/appearance'

/**
 * Text size, theme and movement. They belong to the device, not to the computer that serves Fioca:
 * the phone can have bigger text than the Mac. With no props.
 *
 * @returns the group of three rows
 */
export function AppearanceSettings() {
  const { choice, change } = useAppearance()
  const t = useLanguage().testi.impostazioni.aspetto
  return (
    <SettingsGroup>
      <SettingRow name={t.testo} note={t.nota}>
        <Select
          value={choice.text}
          onChange={(id) => change({ text: id as TextSize })}
          options={[
            ['small', t.piccolo],
            ['normal', t.normale],
            ['large', t.grande]
          ]}
        />
      </SettingRow>
      <SettingRow name={t.tema}>
        <Select
          value={choice.theme}
          onChange={(id) => change({ theme: id as ThemeChoice })}
          options={[
            ['dark', t.scuro],
            ['light', t.chiaro],
            ['auto', t.automatico]
          ]}
        />
      </SettingRow>
      <SettingRow name={t.movimento} note={t.movimentoNota}>
        <Select
          value={choice.motion}
          onChange={(id) => change({ motion: id as MotionChoice })}
          options={[
            ['system', t.delSistema],
            ['less', t.meno]
          ]}
        />
      </SettingRow>
    </SettingsGroup>
  )
}

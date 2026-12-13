import { Select } from '../common/Select'
import { SettingsGroup } from './SettingsGroup'
import { SettingRow } from './SettingRow'
import { TabPanel } from './TabPanel'
import { useLanguage } from '../../language'
import { useAppearance } from '../../appearance'
import { chime } from '../../chime'
import type { FontChoice, MotionChoice, SoundChoice, TextSize, ThemeChoice } from '../../../../shared/appearance'

/**
 * Text size, theme, movement, typeface and the sound of a finished reply. They belong to the device, not to the computer that serves Fioca:
 * the phone can have bigger text than the Mac. With no props.
 *
 * @returns the tab, one group of five rows
 */
export function AppearanceSettings() {
  const { choice, change } = useAppearance()
  const t = useLanguage().testi.impostazioni.aspetto
  return (
    <TabPanel id="aspetto">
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
              ['paper', t.carta],
              ['contrast', t.contrasto],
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
        <SettingRow name={t.carattere} note={t.carattereNota}>
          <Select
            value={choice.font}
            onChange={(id) => change({ font: id as FontChoice })}
            options={[
              ['normal', t.normale],
              ['easy', t.facile]
            ]}
          />
        </SettingRow>
        <SettingRow name={t.suono} note={t.suonoNota}>
          <Select
            value={choice.sound}
            onChange={(id) => {
              change({ sound: id as SoundChoice })
              // Played at once: it shows what was chosen, and the click is what lets a browser play it later.
              if (id === 'on') chime()
            }}
            options={[
              ['off', t.spento],
              ['on', t.acceso]
            ]}
          />
        </SettingRow>
      </SettingsGroup>
    </TabPanel>
  )
}

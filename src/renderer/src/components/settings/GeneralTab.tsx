import { ChevronRight } from 'lucide-react'
import { LINGUE, TESTI, type SceltaLingua, type Testi } from '../../../../shared/lingue/index'
import type { Settings } from '../../../../shared/types'
import { Select } from '../common/Select'
import { SettingsGroup } from './SettingsGroup'
import { Toggle } from './Toggle'
import { TabPanel } from './TabPanel'
import { SettingRow } from './SettingRow'
import type { SettingsTab, SetSetting } from './tabs'

/**
 * The "general" tab: language, opening at login, reasoning, daily digest and checklist.
 *
 * @param props.scheda tab open now
 * @param props.form settings being edited
 * @param props.set changes one setting in the form
 * @param props.testi all the texts in the chosen language
 * @param props.sulMac true in the window of the computer that acts as server
 * @param props.digestChiuso true when the digest cannot be changed from this device
 * @param props.onControlla opens the checklist; absent when there is none
 * @returns the panel of the tab
 */
export function GeneralTab({
  scheda,
  form,
  set,
  testi,
  sulMac,
  digestChiuso,
  onControlla
}: {
  scheda: SettingsTab
  form: Settings
  set: SetSetting
  testi: Testi
  sulMac: boolean
  digestChiuso: boolean
  onControlla?: () => void
}) {
  const t = testi.impostazioni
  return (
    <TabPanel id="generali" selected={scheda}>
      <SettingsGroup>
        {/* First, and named in two languages: someone who does not read Italian has to find it. */}
        <SettingRow name="Lingua · Language" note={testi.lingua.spiegazione}>
          <Select
            label="Lingua · Language"
            value={form.lingua}
            onChange={(id) => set('lingua', id as SceltaLingua)}
            options={[['auto', testi.lingua.automatica], ...LINGUE.map((lingua): [string, string] => [lingua, TESTI[lingua].nome])]}
          />
        </SettingRow>
        {sulMac && (
          <Toggle
            name={t.avvio.nome}
            note={t.avvio.nota}
            checked={Boolean(form.apriAllAvvio)}
            onChange={(acceso) => set('apriAllAvvio', acceso)}
          />
        )}
        <Toggle
          name={t.ragiona.nome}
          note={t.ragiona.nota}
          checked={form.think}
          onChange={(acceso) => set('think', acceso)}
        />
      </SettingsGroup>
      <SettingsGroup>
        <Toggle
          name={t.digest.nome}
          note={t.digest.nota}
          disabled={digestChiuso}
          checked={Boolean(form.digestOra)}
          onChange={(acceso) => set('digestOra', acceso ? '07:30' : '')}
        />
        {form.digestOra && (
          <SettingRow name={t.digest.aCheOra}>
            <input
              type="time"
              value={form.digestOra}
              disabled={digestChiuso}
              aria-label={t.digest.ora}
              onChange={(event) => event.target.value && set('digestOra', event.target.value)}
              className="field w-32"
            />
          </SettingRow>
        )}
        {digestChiuso && (
          <p className="px-4 py-3 text-xs leading-5 text-amber-100/80">{t.digest.chiuso}</p>
        )}
      </SettingsGroup>
      {onControlla && (
        <SettingsGroup>
          <button type="button" onClick={onControlla} className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left hover:bg-white/5">
            <span>
              {t.controlla.nome}
              <span className="block text-xs leading-5 text-white/45">{t.controlla.nota}</span>
            </span>
            <ChevronRight size={16} className="shrink-0 text-white/45" aria-hidden="true" />
          </button>
        </SettingsGroup>
      )}
    </TabPanel>
  )
}

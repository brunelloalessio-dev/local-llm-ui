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
 * @param props.tab tab open now
 * @param props.form settings being edited
 * @param props.set changes one setting in the form
 * @param props.all all the texts in the chosen language
 * @param props.onServer true in the window of the computer that acts as server
 * @param props.digestLocked true when the digest cannot be changed from this device
 * @param props.onCheckSetup opens the checklist; absent when there is none
 * @returns the panel of the tab
 */
export function GeneralTab({
  tab,
  form,
  set,
  all,
  onServer,
  digestLocked,
  onCheckSetup
}: {
  tab: SettingsTab
  form: Settings
  set: SetSetting
  all: Testi
  onServer: boolean
  digestLocked: boolean
  onCheckSetup?: () => void
}) {
  const t = all.impostazioni
  return (
    <TabPanel id="generali" selected={tab}>
      <SettingsGroup>
        {/* First, and named in two languages: someone who does not read Italian has to find it. */}
        <SettingRow name="Lingua · Language" note={all.lingua.spiegazione}>
          <Select
            label="Lingua · Language"
            value={form.lingua}
            onChange={(id) => set('lingua', id as SceltaLingua)}
            options={[
              ['auto', all.lingua.automatica],
              ...LINGUE.map((code): [string, string] => [code, TESTI[code].nome])
            ]}
          />
        </SettingRow>
        {onServer && (
          <Toggle
            name={t.avvio.nome}
            note={t.avvio.nota}
            checked={Boolean(form.apriAllAvvio)}
            onChange={(on) => set('apriAllAvvio', on)}
          />
        )}
        <Toggle name={t.ragiona.nome} note={t.ragiona.nota} checked={form.think} onChange={(on) => set('think', on)} />
      </SettingsGroup>
      <SettingsGroup>
        <Toggle
          name={t.digest.nome}
          note={t.digest.nota}
          disabled={digestLocked}
          checked={Boolean(form.digestOra)}
          onChange={(on) => set('digestOra', on ? '07:30' : '')}
        />
        {form.digestOra && (
          <SettingRow name={t.digest.aCheOra}>
            <input
              type="time"
              value={form.digestOra}
              disabled={digestLocked}
              aria-label={t.digest.ora}
              onChange={(event) => event.target.value && set('digestOra', event.target.value)}
              className="field w-32"
            />
          </SettingRow>
        )}
        {digestLocked && <p className="px-4 py-3 text-xs leading-5 text-amber-100/80">{t.digest.chiuso}</p>}
      </SettingsGroup>
      {onCheckSetup && (
        <SettingsGroup>
          <button
            type="button"
            onClick={onCheckSetup}
            className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left hover:bg-white/5"
          >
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

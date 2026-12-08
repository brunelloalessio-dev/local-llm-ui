import type { Testi } from '../../../../shared/lingue/index'
import type { Settings } from '../../../../shared/types'
import { Select } from '../common/Select'
import { Field } from './Field'
import { leavesComputer } from './leavesComputer'
import { SettingsGroup } from './SettingsGroup'
import { TabPanel } from './TabPanel'
import { SettingRow } from './SettingRow'
import type { SettingsTab, SetSetting } from './tabs'

/**
 * The "model" tab: which server answers, default model, context, temperature, search and Python.
 *
 * ! Server, address, key and Python path are shown only on the computer that acts as server:
 * ! they must not be readable or changeable from other devices.
 *
 * @param props.scheda tab open now
 * @param props.form settings being edited
 * @param props.set changes one setting in the form
 * @param props.t Settings texts
 * @param props.sulMac true in the window of the computer that acts as server
 * @param props.pythonMsg error about the Python path, empty if none
 * @param props.setPythonMsg changes that error
 * @returns the panel of the tab
 */
export function ModelTab({
  scheda,
  form,
  set,
  t,
  sulMac,
  pythonMsg,
  setPythonMsg
}: {
  scheda: SettingsTab
  form: Settings
  set: SetSetting
  t: Testi['impostazioni']
  sulMac: boolean
  pythonMsg: string
  setPythonMsg: (message: string) => void
}) {
  return (
    <TabPanel id="modello" selected={scheda}>
      {sulMac ? (
        <SettingsGroup>
          <SettingRow name={t.server.nome} note={t.server.nota}>
            <Select
              label={t.server.nome}
              value={form.provider || 'ollama'}
              onChange={(id) => set('provider', id === 'openai' ? 'openai' : 'ollama')}
              options={[
                ['ollama', 'Ollama'],
                ['openai', t.server.formatoOpenAI]
              ]}
            />
          </SettingRow>
          {form.provider === 'openai' ? (
            <>
              <Field label={t.server.indirizzo} hint={t.server.indirizzoNota}>
                <input
                  value={form.openaiBaseUrl || ''}
                  onChange={(event) => set('openaiBaseUrl', event.target.value)}
                  className="field"
                  spellCheck={false}
                  placeholder="http://127.0.0.1:1234/v1"
                />
              </Field>
              <Field label={t.server.chiave} hint={t.server.chiaveNota}>
                <input
                  type="password"
                  value={form.apiKey || ''}
                  onChange={(event) => set('apiKey', event.target.value)}
                  className="field"
                  spellCheck={false}
                  autoComplete="off"
                  placeholder={t.server.chiaveVuota}
                />
              </Field>
              {leavesComputer(form.openaiBaseUrl) && (
                <p className="px-4 py-3 text-xs leading-5 text-amber-100/80">
                  {t.server.esce}
                </p>
              )}
            </>
          ) : (
            <Field label={t.server.ollama} hint={t.server.ollamaNota}>
              <input
                value={form.ollamaUrl}
                onChange={(event) => set('ollamaUrl', event.target.value)}
                className="field"
                spellCheck={false}
              />
            </Field>
          )}
        </SettingsGroup>
      ) : (
        <p className="px-1 text-xs leading-5 text-white/55">{t.server.soloComputer}</p>
      )}
      <SettingsGroup>
        <Field
          label={t.modello.nuove}
          hint={t.modello.nuoveNota}
        >
          <input value={form.defaultModel} onChange={(event) => set('defaultModel', event.target.value)} className="field" spellCheck={false} />
        </Field>
        <SettingRow
          name={t.modello.contesto}
          note={form.provider === 'openai' ? t.modello.contestoOpenAI : t.modello.contestoNota}
        >
          <input
            type="number"
            min={1024}
            max={131072}
            aria-label={t.modello.contesto}
            value={form.numCtx}
            onChange={(event) => set('numCtx', Number(event.target.value))}
            className="field w-28"
          />
        </SettingRow>
        <SettingRow name={t.modello.fantasia} note={t.modello.fantasiaNota}>
          <input
            type="number"
            min={0}
            max={2}
            step={0.1}
            aria-label={t.modello.fantasia}
            value={form.temperature}
            onChange={(event) => set('temperature', Number(event.target.value))}
            className="field w-20"
          />
        </SettingRow>
      </SettingsGroup>
      <SettingsGroup>
        <SettingRow name={t.modello.risultati} note={t.modello.risultatiNota}>
          <input
            type="number"
            min={1}
            max={8}
            aria-label={t.modello.risultati}
            value={form.maxResults}
            onChange={(event) => set('maxResults', Number(event.target.value))}
            className="field w-20"
          />
        </SettingRow>
        {sulMac && (
          <div className="px-4 py-3">
            <span className="block">{t.modello.python}</span>
            <div className="mt-2 flex gap-2">
              <input
                value={form.pythonPath}
                aria-label={t.modello.python}
                onChange={(event) => {
                  setPythonMsg('')
                  set('pythonPath', event.target.value)
                }}
                className="field min-w-0"
                spellCheck={false}
              />
              <button
                type="button"
                className="shrink-0 rounded-xl border border-white/15 px-3 hover:bg-white/10"
                onClick={() => {
                  void window.lume.pickPython().then((path) => {
                    if (path) {
                      setPythonMsg('')
                      set('pythonPath', path)
                    }
                  })
                }}
              >
                {t.modello.sfoglia}
              </button>
            </div>
            {pythonMsg && <p className="mt-1 text-xs text-red-300">{pythonMsg}</p>}
            <p className="mt-1 text-xs leading-5 text-white/45">
              {t.modello.pythonNota}
            </p>
          </div>
        )}
      </SettingsGroup>
    </TabPanel>
  )
}

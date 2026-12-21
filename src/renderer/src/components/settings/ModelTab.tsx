import { searxngAddress } from '../../../../shared/searxng'
import { Select } from '../common/Select'
import { InstalledModels } from './InstalledModels'
import { ModelMemoryRow } from './ModelMemoryRow'
import { FoundServers } from './FoundServers'
import { Field } from './Field'
import { leavesComputer } from './leavesComputer'
import { SettingsGroup } from './SettingsGroup'
import { TabPanel } from './TabPanel'
import { SettingRow } from './SettingRow'
import { Switch } from './Switch'
import { Toggle } from './Toggle'
import { useLanguage } from '../../language'
import { isOnServer, useMayChange, useSettingsForm } from './settingsState'

/**
 * The "model" tab: which server answers, default model, context, temperature, search and Python.
 *
 * ! Server, address, key and Python path are shown only on the computer that acts as server:
 * ! they must not be readable or changeable from other devices. A paired computer with the permission sees
 * ! the addresses, and writes the key without ever reading it.
 *
 * @param props.pythonMsg error about the Python path, empty if none
 * @param props.setPythonMsg changes that error
 * @returns the panel of the tab
 */
export function ModelTab({ pythonMsg, setPythonMsg }: { pythonMsg: string; setPythonMsg: (message: string) => void }) {
  const { form, set, toggle } = useSettingsForm()
  const t = useLanguage().testi.impostazioni
  const onServer = isOnServer()
  const connections = useMayChange('connections')
  return (
    <TabPanel id="modello">
      <ModelMemoryRow />
      {connections ? (
        <SettingsGroup title={t.titoli.server}>
          <SettingRow name={t.server.nome} note={t.server.nota}>
            <Select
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
              {window.lume.preparazione && <FoundServers />}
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
                  placeholder={onServer ? t.server.chiaveVuota : t.server.keepsSecret}
                />
              </Field>
              <Field label={t.server.intestazioni} hint={t.server.intestazioniNota}>
                <textarea
                  value={form.extraHeaders || ''}
                  onChange={(event) => set('extraHeaders', event.target.value)}
                  className="field"
                  rows={3}
                  spellCheck={false}
                  autoComplete="off"
                  placeholder="X-Api-Key: …"
                />
              </Field>
              {leavesComputer(form.openaiBaseUrl) && (
                <p className="px-4 py-3 text-xs leading-5 text-amber-100/80">{t.server.esce}</p>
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
          <Field label={t.server.searxng} hint={t.server.searxngNota}>
            <input
              value={form.searxngUrl || ''}
              onChange={(event) => set('searxngUrl', event.target.value)}
              className="field"
              spellCheck={false}
              placeholder="http://192.168.1.10:8080"
            />
            {form.searxngUrl?.trim() && !searxngAddress(form.searxngUrl) && (
              <p className="px-4 pb-3 text-xs leading-5 text-amber-100/80">{t.server.searxngStorto}</p>
            )}
          </Field>
        </SettingsGroup>
      ) : (
        <p className="px-1 text-xs leading-5 text-white/70">{t.server.soloComputer}</p>
      )}
      {onServer && window.lume.preparazione && (
        <SettingsGroup title={t.titoli.modelli}>
          <InstalledModels />
        </SettingsGroup>
      )}
      <SettingsGroup title={t.titoli.risposte}>
        <Field label={t.modello.nuove} hint={t.modello.nuoveNota}>
          <input
            value={form.defaultModel}
            onChange={(event) => set('defaultModel', event.target.value)}
            className="field"
            spellCheck={false}
          />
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
        <Toggle name={t.modello.riassunto} note={t.modello.riassuntoNota}>
          <Switch checked={form.autoSummary} onChange={(on) => toggle('autoSummary', on)} />
        </Toggle>
        {form.provider !== 'openai' && (
          <SettingRow name={t.modello.acceso} note={t.modello.accesoNota}>
            <Select
              value={form.modelStay}
              onChange={(id) => set('modelStay', id === '5m' || id === 'forever' ? id : '30m')}
              options={[
                ['5m', t.modello.acceso5],
                ['30m', t.modello.acceso30],
                ['forever', t.modello.accesoSempre]
              ]}
            />
          </SettingRow>
        )}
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
      <SettingsGroup title={t.titoli.web}>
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
        <Toggle name={t.modello.approfondita} note={t.modello.approfonditaNota}>
          <Switch checked={form.deepSearch} onChange={(on) => toggle('deepSearch', on)} />
        </Toggle>
        {onServer && (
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
                className="shrink-0 rounded-xl border border-white/20 px-3 text-sm hover:bg-white/10"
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
            <p className="mt-1 text-xs leading-5 text-white/70">{t.modello.pythonNota}</p>
          </div>
        )}
      </SettingsGroup>
    </TabPanel>
  )
}

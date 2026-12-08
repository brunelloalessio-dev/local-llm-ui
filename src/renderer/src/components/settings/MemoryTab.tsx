import { useState } from 'react'
import { Field } from './Field'
import { SettingsGroup } from './SettingsGroup'
import { TabPanel } from './TabPanel'
import { baseNotebook } from '../../../../shared/notebooks'
import { useLanguage } from '../../language'
import { CharacterCount } from './CharacterCount'
import { useSettingsForm } from './settingsState'

/**
 * The "memory" tab: what the model remembers, how it answers and which sites it prefers.
 * It edits the base notebook. With no props.
 *
 * @returns the panel of the tab
 */
export function MemoryTab() {
  const { form, editNotebook } = useSettingsForm()
  const t = useLanguage().testi.impostazioni
  const notebook = baseNotebook(form.quaderni)
  const [fileMsg, setFileMsg] = useState('')

  return (
    <TabPanel id="memoria">
      <p className="px-1 text-xs leading-5 text-white/45">{t.memoria.dove}</p>
      {notebook && (
        <>
          <SettingsGroup>
            <Field
              label={
                <>
                  {t.memoria.ricorda}
                  <CharacterCount text={notebook.nota} max={20000} />
                </>
              }
            >
              <textarea
                value={notebook.nota}
                onChange={(event) => editNotebook({ nota: event.target.value })}
                rows={6}
                maxLength={20000}
                placeholder={t.memoria.ricordaEsempio}
                className="field min-h-28 resize-y"
              />
            </Field>
            <Field
              label={
                <>
                  {t.memoria.rispondi}
                  <CharacterCount text={notebook.consegna || ''} max={8000} />
                </>
              }
            >
              <textarea
                value={notebook.consegna || ''}
                onChange={(event) => editNotebook({ consegna: event.target.value })}
                rows={3}
                maxLength={8000}
                placeholder={t.memoria.rispondiEsempio}
                className="field min-h-20 resize-y"
              />
            </Field>
            <Field
              label={
                <>
                  {t.memoria.siti}
                  <CharacterCount text={notebook.fonti || ''} max={2000} />
                </>
              }
            >
              <textarea
                value={notebook.fonti || ''}
                onChange={(event) => editNotebook({ fonti: event.target.value })}
                rows={3}
                maxLength={2000}
                placeholder={t.memoria.sitiEsempio}
                className="field min-h-20 resize-y"
              />
            </Field>
          </SettingsGroup>
          <div className="px-1">
            <button
              type="button"
              onClick={() => {
                setFileMsg('')
                void window.lume.apriQuaderno(notebook.id).then((result) => {
                  if (!result.ok) setFileMsg(result.errore || t.memoria.nonSiApre)
                })
              }}
              className="text-xs text-white/65 underline decoration-white/20 underline-offset-2 hover:text-white"
            >
              {t.memoria.apri}
            </button>
            <p className="mt-1 text-xs leading-5 text-white/45">{t.memoria.file}</p>
            {fileMsg && <p className="text-xs text-red-300">{fileMsg}</p>}
          </div>
        </>
      )}
    </TabPanel>
  )
}

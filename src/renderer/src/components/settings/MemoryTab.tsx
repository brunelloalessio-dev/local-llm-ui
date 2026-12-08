import { useState } from 'react'
import type { Testi } from '../../../../shared/lingue/index'
import type { Notebook } from '../../../../shared/types'
import { Field } from './Field'
import { SettingsGroup } from './SettingsGroup'
import { TabPanel } from './TabPanel'
import type { SettingsTab } from './tabs'

/**
 * The "memory" tab: what the model remembers, how it answers and which sites it prefers.
 *
 * @param props.tab tab open now
 * @param props.notebook notebook being edited
 * @param props.editNotebook applies a change to that notebook
 * @param props.t Settings texts
 * @returns the panel of the tab
 */
export function MemoryTab({
  tab,
  notebook,
  editNotebook,
  t
}: {
  tab: SettingsTab
  notebook: Notebook
  editNotebook: (patch: Partial<Notebook>) => void
  t: Testi['impostazioni']
}) {
  const [fileMsg, setFileMsg] = useState('')

  return (
    <TabPanel id="memoria" selected={tab}>
      <p className="px-1 text-xs leading-5 text-white/45">
        {t.memoria.dove}
      </p>
      {notebook && (
        <>
          <SettingsGroup>
            <Field label={t.memoria.ricorda} counter={`${notebook.nota.length} / 20000`}>
              <textarea
                value={notebook.nota}
                onChange={(event) => editNotebook({ nota: event.target.value })}
                rows={6}
                maxLength={20000}
                placeholder={t.memoria.ricordaEsempio}
                className="field min-h-28 resize-y"
              />
            </Field>
            <Field label={t.memoria.rispondi} counter={`${(notebook.consegna || '').length} / 8000`}>
              <textarea
                value={notebook.consegna || ''}
                onChange={(event) => editNotebook({ consegna: event.target.value })}
                rows={3}
                maxLength={8000}
                placeholder={t.memoria.rispondiEsempio}
                className="field min-h-20 resize-y"
              />
            </Field>
            <Field label={t.memoria.siti} counter={`${(notebook.fonti || '').length} / 2000`}>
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
            <p className="mt-1 text-xs leading-5 text-white/45">
              {t.memoria.file}
            </p>
            {fileMsg && <p className="text-xs text-red-300">{fileMsg}</p>}
          </div>
        </>
      )}
    </TabPanel>
  )
}

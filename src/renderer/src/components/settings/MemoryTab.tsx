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
 * @param props.scheda tab open now
 * @param props.attivo notebook being edited
 * @param props.scriviQuaderno applies a change to that notebook
 * @param props.t Settings texts
 * @returns the panel of the tab
 */
export function MemoryTab({
  scheda,
  attivo,
  scriviQuaderno,
  t
}: {
  scheda: SettingsTab
  attivo: Notebook
  scriviQuaderno: (patch: Partial<Notebook>) => void
  t: Testi['impostazioni']
}) {
  const [fileMsg, setFileMsg] = useState('')

  return (
    <TabPanel id="memoria" selected={scheda}>
      <p className="px-1 text-xs leading-5 text-white/45">
        {t.memoria.dove}
      </p>
      {attivo && (
        <>
          <SettingsGroup>
            <Field label={t.memoria.ricorda} counter={`${attivo.nota.length} / 20000`}>
              <textarea
                value={attivo.nota}
                onChange={(event) => scriviQuaderno({ nota: event.target.value })}
                rows={6}
                maxLength={20000}
                placeholder={t.memoria.ricordaEsempio}
                className="field min-h-28 resize-y"
              />
            </Field>
            <Field label={t.memoria.rispondi} counter={`${(attivo.consegna || '').length} / 8000`}>
              <textarea
                value={attivo.consegna || ''}
                onChange={(event) => scriviQuaderno({ consegna: event.target.value })}
                rows={3}
                maxLength={8000}
                placeholder={t.memoria.rispondiEsempio}
                className="field min-h-20 resize-y"
              />
            </Field>
            <Field label={t.memoria.siti} counter={`${(attivo.fonti || '').length} / 2000`}>
              <textarea
                value={attivo.fonti || ''}
                onChange={(event) => scriviQuaderno({ fonti: event.target.value })}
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
                void window.lume.apriQuaderno(attivo.id).then((risultato) => {
                  if (!risultato.ok) setFileMsg(risultato.errore || t.memoria.nonSiApre)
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

import { useState } from 'react'
import { SettingsBlock } from './SettingsBlock'
import { TabPanel } from './TabPanel'
import { baseNotebook } from '../../../../shared/notebooks'
import { useLanguage } from '../../language'
import { MemoryCleanup } from './MemoryCleanup'
import { MemoryNotes } from './MemoryNotes'
import { MemoryOverview } from './MemoryOverview'
import { useSettingsForm } from './settingsState'

/**
 * The "memory" tab: what the model remembers, how it answers and which sites it prefers.
 * It edits the base notebook. With no props.
 *
 * @returns the panel of the tab
 */
export function MemoryTab() {
  const { form } = useSettingsForm()
  const t = useLanguage().testi.impostazioni
  const notebook = baseNotebook(form.quaderni)
  const [fileMsg, setFileMsg] = useState('')

  return (
    <TabPanel id="memoria">
      <p className="px-1 text-xs leading-5 text-white/70">{t.memoria.dove}</p>
      <SettingsBlock title={t.titoli.note}>
        <MemoryNotes />
      </SettingsBlock>
      <SettingsBlock title={t.titoli.tutto}>
        <MemoryOverview />
      </SettingsBlock>
      <SettingsBlock title={t.titoli.pulizia}>
        <MemoryCleanup />
      </SettingsBlock>
      {notebook && (
        <SettingsBlock title={t.titoli.fileNote}>
          <div className="px-1">
            <button
              type="button"
              onClick={() => {
                setFileMsg('')
                void window.lume.apriQuaderno(notebook.id).then((result) => {
                  if (!result.ok) setFileMsg(result.errore || t.memoria.nonSiApre)
                })
              }}
              className="min-h-9 py-1 text-sm text-white underline decoration-white/20 underline-offset-2"
            >
              {t.memoria.apri}
            </button>
            <p className="mt-1 text-xs leading-5 text-white/70">{t.memoria.file}</p>
            {fileMsg && <p className="text-xs text-red-300">{fileMsg}</p>}
          </div>
        </SettingsBlock>
      )}
    </TabPanel>
  )
}

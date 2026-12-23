import { useState } from 'react'
import { useLanguage } from '../../language'
import { Sheet } from '../common/Sheet'
import { DossierRead } from '../dossier/DossierRead'
import { ProjectDocumentViewer } from '../viewer/ProjectDocumentViewer'
import { LedgerSpending } from './LedgerSpending'
import { LedgerThings } from './LedgerThings'
import { LedgerViewContext } from './ledgerView'
import { useLedger } from './useLedger'

const TABS = ['spending', 'things'] as const

/**
 * What was spent and what was bought, from the papers of every project (proposal A of 23/12/2026). Opened, it asks
 * nothing of the model: a document never read is read only with its button. No props.
 *
 * @returns the sheet
 */
export function LedgerSheet() {
  const words = useLanguage().testi.ledger
  const view = useLedger()
  const [tab, setTab] = useState<(typeof TABS)[number]>('spending')
  const { opened, open, ready, reading } = view
  return (
    <LedgerViewContext.Provider value={view}>
      <Sheet title={words.title} subtitle={words.subtitle}>
        <div className="space-y-4 text-sm">
          <div className="flex gap-2" role="tablist" aria-label={words.title}>
            {TABS.map((one) => (
              <button
                key={one}
                type="button"
                role="tab"
                aria-selected={tab === one}
                onClick={() => setTab(one)}
                className={`btn btn-ghost ${tab === one ? 'bg-white/10' : ''}`}
              >
                {words.tabs[one]}
              </button>
            ))}
          </div>
          {ready && <DossierRead state={reading} />}
          {ready && (tab === 'spending' ? <LedgerSpending /> : <LedgerThings />)}
        </div>
      </Sheet>
      {opened && <ProjectDocumentViewer place={opened} onClose={() => open(null)} />}
    </LedgerViewContext.Provider>
  )
}

import { FileSearch } from 'lucide-react'
import { CONTRACT_KINDS, type ContractCheck } from '../../../../shared/contract'
import { useLanguage } from '../../language'
import { DocumentViewer } from '../viewer/DocumentViewer'
import { ProjectDocumentViewer } from '../viewer/ProjectDocumentViewer'
import { ContractRows } from './ContractRows'
import { useDocumentOpen } from './useDocumentOpen'

/**
 * A contract that was checked (proposal B of 23/12/2026): five things, each with the sentence of the contract under it,
 * which opens the document at its page. What is not there is said.
 *
 * @param props.check what was found
 * @returns the card
 */
export function ContractCard({ check }: { check: ContractCheck }) {
  const words = useLanguage().testi.contract
  const viewer = useDocumentOpen()
  return (
    <section className="answer-card" aria-label={words.title}>
      <p className="card-head">
        <FileSearch size={14} className="shrink-0" aria-hidden="true" />
        <span className="shrink-0">{words.title}</span>
        <span className="ml-auto min-w-0 truncate">{check.document}</span>
      </p>
      <dl className="mt-2 divide-y divide-white/10 text-sm">
        {Object.values(CONTRACT_KINDS).map((kind) => (
          <ContractRows
            key={kind}
            kind={kind}
            check={check}
            onOpen={(row) => {
              const place = viewer.place(check, row.page, row.quote)
              return place && (() => viewer.open(place))
            }}
          />
        ))}
      </dl>
      {check.partial && <p className="mt-2 text-xs text-amber-100/80">{words.partial}</p>}
      <p className="mt-2 text-xs text-white/70">{words.note}</p>
      {viewer.opened?.kind === 'attachment' && <DocumentViewer place={viewer.opened.place} onClose={viewer.close} />}
      {viewer.opened?.kind === 'project' && (
        <ProjectDocumentViewer place={viewer.opened.place} onClose={viewer.close} />
      )}
    </section>
  )
}

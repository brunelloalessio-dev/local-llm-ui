import { useState } from 'react'
import { FileText } from 'lucide-react'
import { documentBudget, tooLong } from '../../../../shared/documentParts'
import type { Attachment } from '../../../../shared/types'
import { useLanguage } from '../../language'
import { useChatChoices, useMessageBox, useOpenChat } from '../chat/conversation'
import { COMPARE_PANEL, useRevisionPanel } from '../chat/revisionOpen'
import { DraftDocument } from '../viewer/DraftDocument'
import { RemoveButton } from './RemoveButton'

/**
 * One line for each attached document: its name, whether it was cut or will be read in parts,
 * and the cross that removes it. A click on the name shows the text that was read. With exactly two, «Compare» shows what changed between them.
 *
 * @param props.canCompare false in the panel beside the chat, whose place the comparison would take
 * @returns the lines, none without documents
 */
export function AttachedDocuments({ canCompare = true }: { canCompare?: boolean }) {
  const { casella: labels } = useLanguage().testi
  const { documents, onDocuments } = useMessageBox()
  const { status } = useOpenChat()
  const { numCtx } = useChatChoices()
  const { setOpenId } = useRevisionPanel()
  const compareLabel = useLanguage().testi.compare.open
  const [shown, setShown] = useState(-1)
  // Characters of documents that fit whole in the context.
  const space = documentBudget(numCtx, status?.gestisceMemoria === false)
  /** Whether it was cut, or will be read in parts; empty when it goes whole. */
  const cutNote = (doc: Attachment) =>
    doc.tagliato ? labels.accorciato : tooLong(documents, space) ? labels.aParti : ''
  const lines = documents.map((doc, index) => (
    <div key={`${doc.nome}-${index}`} className="flex items-center gap-2 px-3 pt-2">
      <button
        type="button"
        aria-label={[labels.readDocument(doc.nome), cutNote(doc)].filter(Boolean).join(', ')}
        onClick={() => setShown(index)}
        className="flex min-h-9 min-w-0 items-center gap-2 rounded-xl bg-white/[0.06] px-3 py-1 text-sm text-white/70 hover:bg-white/10"
      >
        <FileText size={15} className="shrink-0" />
        <span className="truncate">{doc.nome}</span>
        {cutNote(doc) && <span className="shrink-0 text-xs text-white/70">{cutNote(doc)}</span>}
      </button>
      <RemoveButton
        label={labels.togli(doc.nome)}
        onClick={() => onDocuments(documents.filter((_, i) => i !== index))}
      />
    </div>
  ))
  return (
    <>
      {lines}
      {documents[shown] && <DraftDocument doc={documents[shown]} onClose={() => setShown(-1)} />}
      {canCompare && documents.length === 2 && (
        <div className="px-3 pt-2">
          <button type="button" onClick={() => setOpenId(COMPARE_PANEL)} className="btn btn-outline">
            {compareLabel}
          </button>
        </div>
      )}
    </>
  )
}

import { useState } from 'react'
import { attachmentsOf } from '../../../../shared/attachments'
import type { BillGroup } from '../../../../shared/billsCompare'
import type { AttachmentPlace } from '../viewer/DocumentViewer'
import { useOpenChat } from './conversation'
import type { CitedPlace } from './useCitation'

/**
 * Opens the document a figure of a bill comes from, at its page: an attached file, or one of the project.
 *
 * @returns `place`, which says where a figure is (null when it cannot be opened here), `open`, what is open and `close`
 */
export function useBillOpen() {
  const messages = useOpenChat().conversation?.messages ?? []
  const [opened, open] = useState<CitedPlace | null>(null)
  /** ! The texts of a project are only in the window: from the phone its figures are not buttons. */
  const place = (bill: BillGroup['bills'][number], page: number | null): CitedPlace | null => {
    if (bill.project)
      return window.lume.projectDocs
        ? { kind: 'project', place: { projectId: bill.project, name: bill.document, page } }
        : null
    const found = messages
      .flatMap((message) =>
        attachmentsOf(message).map((doc, index): AttachmentPlace => ({ messageId: message.id, index, doc }))
      )
      .reverse()
      .find(({ doc }) => doc.nome === bill.document)
    return found ? { kind: 'attachment', place: { ...found, page: page ?? undefined } } : null
  }
  return { place, open, opened, close: () => open(null) }
}

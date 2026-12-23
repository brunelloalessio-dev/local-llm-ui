import { useState } from 'react'
import { attachmentsOf } from '../../../../shared/attachments'
import type { AttachmentPlace } from '../viewer/DocumentViewer'
import { useOpenChat } from './conversation'
import type { CitedPlace } from './useCitation'

/**
 * Opens the document something on a card comes from, at its page: an attached file, or one of the project.
 *
 * @returns `place`, which says where it is (null when it cannot be opened here), `open`, what is open and `close`
 */
export function useDocumentOpen() {
  const messages = useOpenChat().conversation?.messages ?? []
  const [opened, open] = useState<CitedPlace | null>(null)
  /** ! The texts of a project are only in the window: from the phone they do not open. */
  const place = (of: { document: string; project?: string }, page: number | null, quote = ''): CitedPlace | null => {
    // A few words are enough to land on the line, and a break in the middle of a long sentence would hide it.
    const find = quote.split(/\s+/).slice(0, 5).join(' ') || undefined
    if (of.project)
      return window.lume.projectDocs
        ? { kind: 'project', place: { projectId: of.project, name: of.document, page, find } }
        : null
    const found = messages
      .flatMap((message) =>
        attachmentsOf(message).map((doc, index): AttachmentPlace => ({ messageId: message.id, index, doc }))
      )
      .reverse()
      .find(({ doc }) => doc.nome === of.document)
    return found ? { kind: 'attachment', place: { ...found, page: page ?? undefined, find } } : null
  }
  return { place, open, opened, close: () => open(null) }
}

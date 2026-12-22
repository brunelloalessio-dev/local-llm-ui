import { useCallback, useState } from 'react'
import { useLatest } from '../../app/useLatest'
import { attachmentsOf } from '../../../../shared/attachments'
import { documentAtPage, pdfAtPage } from '../../../../shared/documentCitations'
import type { UiMessage } from '../../../../shared/types'
import type { AttachmentPlace } from '../viewer/DocumentViewer'
import { useOpenChat } from './conversation'

/** A project document opened at a page, or from the top. Its text is asked to the computer by the viewer. */
export type ProjectDocumentPlace = { projectId: string; name: string; page: number | null }

/** What a citation opened: a PDF of the chat, or a document of the project. */
export type CitedPlace =
  { kind: 'attachment'; place: AttachmentPlace } | { kind: 'project'; place: ProjectDocumentPlace }

/**
 * What an answer can cite among the files attached at or before it: the PDFs still on this computer, and the books,
 * whose text is in the message, so also from the phone.
 *
 * @param messages - the chat
 * @param end - where the answer is, or -1 when it is not found
 * @returns the PDFs, those of the latest message first
 */
function attachedPdfs(messages: UiMessage[], end: number): Omit<AttachmentPlace, 'page'>[] {
  return messages
    .slice(0, end < 0 ? messages.length : end + 1)
    .reverse()
    .filter((message) => message.role === 'user')
    .flatMap((message) => attachmentsOf(message).map((doc, index) => ({ messageId: message.id, index, doc })))
    .filter(
      ({ doc }) => /\.epub$/i.test(doc.nome) || (window.lume.originals && doc.originalPath && /\.pdf$/i.test(doc.nome))
    )
}

/**
 * Finds what an answer cites at a page: first a project document its search found at that page, then
 * the PDF attached at or before it that says what the answer says. Project documents open only in the window, where their text is.
 *
 * @param messageId - the answer
 * @returns `open`, to show the document at a page, or null when there is nothing to open; and what is shown
 */
export function useCitation(messageId: string) {
  const conversation = useOpenChat().conversation
  const [opened, setOpened] = useState<CitedPlace | null>(null)
  const messages = conversation?.messages
  const end = messages ? messages.findIndex((message) => message.id === messageId) : -1
  const pdfs = messages ? attachedPdfs(messages, end) : []
  const traces = end >= 0 ? messages?.[end].traces : undefined
  const projectId = window.lume.projectDocs ? conversation?.quadernoId : undefined
  const searched = Boolean(projectId && traces?.some((trace) => trace.pages?.length))

  /** Opens the project document that holds the page, or else the PDF of the chat. */
  const open = (page: number) => {
    const name = projectId ? documentAtPage(traces, page) : null
    if (projectId && name) setOpened({ kind: 'project', place: { projectId, name, page } })
    else if (pdfs.length) {
      const texts = pdfs.map(({ doc }) => ({ name: doc.nome, text: doc.testo }))
      const pdf = pdfs[pdfAtPage(texts, page, messages?.[end]?.content ?? '')]
      setOpened({ kind: 'attachment', place: { ...pdf, page } })
    }
  }
  // ! Always the same function: a new one at every render draws the answer again from nothing, and what is being
  // written in a card of it (a contact to correct) would be lost.
  const latest = useLatest(open)
  const stable = useCallback((page: number) => latest.current(page), [latest])
  return { open: pdfs.length || searched ? stable : null, opened, close: () => setOpened(null) }
}

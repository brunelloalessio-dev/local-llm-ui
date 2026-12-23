import { useCallback, useState } from 'react'
import { useLatest } from '../../app/useLatest'
import { attachmentsOf } from '../../../../shared/attachments'
import { documentAtPage, isBook, pdfAtPage } from '../../../../shared/documentCitations'
import type { UiMessage } from '../../../../shared/types'
import type { AttachmentPlace } from '../viewer/DocumentViewer'
import { useOpenChat } from './conversation'

/** A project document opened at a page, or from the top. Its text is asked to the computer by the viewer. */
export type ProjectDocumentPlace = { projectId: string; name: string; page: number | null; find?: string }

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
function citable(messages: UiMessage[], end: number): Omit<AttachmentPlace, 'page'>[] {
  return messages
    .slice(0, end < 0 ? messages.length : end + 1)
    .reverse()
    .filter((message) => message.role === 'user')
    .flatMap((message) => attachmentsOf(message).map((doc, index) => ({ messageId: message.id, index, doc })))
    .filter(({ doc }) => isBook(doc.nome) || (window.lume.originals && doc.originalPath && /\.pdf$/i.test(doc.nome)))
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
  const attached = messages ? citable(messages, end) : []
  const traces = end >= 0 ? messages?.[end].traces : undefined
  const projectId = window.lume.projectDocs ? conversation?.quadernoId : undefined
  const searched = Boolean(projectId && traces?.some((trace) => trace.pages?.length))

  /** Opens the project document that holds the page or chapter, or else the file of the chat. */
  const open = (page: number, chapter: boolean) => {
    const name = projectId ? documentAtPage(traces, page, chapter) : null
    // ! A chapter is only in a book, and a page only in a PDF: with both attached, each opens its own.
    const files = attached.filter(({ doc }) => isBook(doc.nome) === chapter)
    if (projectId && name) setOpened({ kind: 'project', place: { projectId, name, page } })
    else if (files.length) {
      const texts = files.map(({ doc }) => ({ name: doc.nome, text: doc.testo }))
      const file = files[pdfAtPage(texts, page, messages?.[end]?.content ?? '')]
      setOpened({ kind: 'attachment', place: { ...file, page } })
    }
  }
  // ! Always the same function: a new one at every render draws the answer again from nothing, and what is being
  // written in a card of it (a contact to correct) would be lost.
  const latest = useLatest(open)
  const stable = useCallback((page: number, chapter: boolean) => latest.current(page, chapter), [latest])
  return { open: attached.length || searched ? stable : null, opened, close: () => setOpened(null) }
}

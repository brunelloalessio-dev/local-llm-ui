import { useCallback, useState } from 'react'
import { useLatest } from '../../app/useLatest'
import { attachmentsOf } from '../../../../shared/attachments'
import { documentAtPage } from '../../../../shared/documentCitations'
import type { UiMessage } from '../../../../shared/types'
import type { AttachmentPlace } from '../viewer/DocumentViewer'
import { useOpenChat } from './conversation'

/** A project document opened at a page. Its text is asked to the computer by the viewer. */
export type ProjectDocumentPlace = { projectId: string; name: string; page: number }

/** What a citation opened: a PDF of the chat, or a document of the project. */
export type CitedPlace =
  { kind: 'attachment'; place: AttachmentPlace } | { kind: 'project'; place: ProjectDocumentPlace }

/**
 * The last PDF attached at or before an answer, still on this computer.
 *
 * @param messages - the chat
 * @param end - where the answer is, or -1 when it is not found
 * @returns the PDF, or null when there is none
 */
function lastPdf(messages: UiMessage[], end: number): Omit<AttachmentPlace, 'page'> | null {
  if (!window.lume.originals) return null
  for (let at = end < 0 ? messages.length - 1 : end; at >= 0; at--) {
    const message = messages[at]
    if (message.role !== 'user') continue
    const index = attachmentsOf(message).findIndex((doc) => /\.pdf$/i.test(doc.nome) && doc.originalPath)
    if (index >= 0) return { messageId: message.id, index, doc: attachmentsOf(message)[index] }
  }
  return null
}

/**
 * Finds what an answer cites at a page: first a project document its search found at that page, then
 * the last PDF attached at or before it. Project documents open only in the window, where their text is.
 *
 * @param messageId - the answer
 * @returns `open`, to show the document at a page, or null when there is nothing to open; and what is shown
 */
export function useCitation(messageId: string) {
  const conversation = useOpenChat().conversation
  const [opened, setOpened] = useState<CitedPlace | null>(null)
  const messages = conversation?.messages
  const end = messages ? messages.findIndex((message) => message.id === messageId) : -1
  const pdf = messages ? lastPdf(messages, end) : null
  const traces = end >= 0 ? messages?.[end].traces : undefined
  const projectId = window.lume.projectDocs ? conversation?.quadernoId : undefined
  const searched = Boolean(projectId && traces?.some((trace) => trace.pages?.length))

  /** Opens the project document that holds the page, or else the PDF of the chat. */
  const open = (page: number) => {
    const name = projectId ? documentAtPage(traces, page) : null
    if (projectId && name) setOpened({ kind: 'project', place: { projectId, name, page } })
    else if (pdf) setOpened({ kind: 'attachment', place: { ...pdf, page } })
  }
  // ! Always the same function: a new one at every render draws the answer again from nothing, and what is being
  // written in a card of it (a contact to correct) would be lost.
  const latest = useLatest(open)
  const stable = useCallback((page: number) => latest.current(page), [latest])
  return { open: pdf || searched ? stable : null, opened, close: () => setOpened(null) }
}

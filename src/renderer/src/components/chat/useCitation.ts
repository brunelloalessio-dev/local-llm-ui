import { useState } from 'react'
import { attachmentsOf } from '../../../../shared/attachments'
import type { AttachmentPlace } from '../viewer/DocumentViewer'
import { useOpenChat } from './conversation'

/**
 * Finds the PDF an answer is about: the last one attached at or before it, still on this computer.
 *
 * @param messageId - the answer
 * @returns `open`, to show that PDF at a page, or null when there is none; and the place being shown
 */
export function useCitation(messageId: string) {
  const messages = useOpenChat().conversation?.messages
  const [opened, setOpened] = useState<AttachmentPlace | null>(null)
  // Plain computation: the React compiler memoizes it, a manual useMemo here broke the lint.
  const target = (() => {
    if (!messages || !window.lume.originals) return null
    const end = messages.findIndex((message) => message.id === messageId)
    for (let at = end < 0 ? messages.length - 1 : end; at >= 0; at--) {
      const message = messages[at]
      if (message.role !== 'user') continue
      const index = attachmentsOf(message).findIndex((doc) => /\.pdf$/i.test(doc.nome) && doc.originalPath)
      if (index >= 0) return { messageId: message.id, index, doc: attachmentsOf(message)[index] }
    }
    return null
  })()
  const open = (page: number) => target && setOpened({ ...target, page })
  return { open: target ? open : null, opened, close: () => setOpened(null) }
}

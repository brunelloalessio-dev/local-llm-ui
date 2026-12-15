import { useEffect, useState } from 'react'
import { FolderOpen } from 'lucide-react'
import type { Attachment } from '../../../../shared/types'
import { useLanguage } from '../../language'
import { useOpenChat } from '../chat/conversation'
import { PdfPages } from './PdfPages'
import { ViewerFrame } from './ViewerFrame'

/** Which attachment of which message. */
export type AttachmentPlace = { messageId: string; index: number; doc: Attachment; page?: number }

/**
 * One document of a message: the pages of a PDF still on the computer, otherwise the text Fioca read.
 *
 * @param props.place the attachment
 * @param props.onClose closes the viewer
 * @returns the viewer
 */
export function DocumentViewer({ place, onClose }: { place: AttachmentPlace; onClose: () => void }) {
  const { messageId, index, doc } = place
  const chatId = useOpenChat().conversation?.id ?? ''
  const labels = useLanguage().testi.chat.viewer
  // undefined while reading; null when there are no pages to draw.
  const [pages, setPages] = useState<Uint8Array | null | undefined>(() =>
    doc.nome.toLowerCase().endsWith('.pdf') && doc.originalPath && window.lume.originals ? undefined : null
  )
  const [gone, setGone] = useState(false)
  const originals = window.lume.originals

  useEffect(() => {
    // Nothing to read: there were never pages to draw.
    if (pages !== undefined) return
    originals?.read(chatId, messageId, index).then(setPages, () => setPages(null))
  }, [chatId, messageId, index, originals, pages])

  /** Opens the folder of the file, or says it is not there any more. */
  async function show() {
    if (!(await originals?.show(chatId, messageId, index))) setGone(true)
  }

  return (
    <ViewerFrame title={doc.nome} onClose={onClose}>
      {originals && doc.originalPath && (
        <div className="flex items-center gap-3 px-4 py-2 text-sm">
          <button
            type="button"
            onClick={() => void show()}
            className="min-h-9 py-1 text-sm flex items-center gap-2 rounded-lg border border-white/10 px-3 hover:bg-white/10"
          >
            <FolderOpen size={15} />
            {labels.show}
          </button>
          {gone && <span className="text-white/70">{labels.gone}</span>}
        </div>
      )}
      {pages ? (
        <PdfPages data={pages} startPage={place.page} />
      ) : (
        pages === null && (
          <div className="min-h-0 flex-1 overflow-y-auto px-4 py-3">
            <p className="mx-auto mb-3 max-w-2xl text-xs text-white/70">{labels.textOnly}</p>
            <p className="selezionabile mx-auto max-w-2xl whitespace-pre-wrap text-sm leading-6">{doc.testo}</p>
          </div>
        )
      )}
    </ViewerFrame>
  )
}

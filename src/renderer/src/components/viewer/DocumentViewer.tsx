import { useEffect, useState } from 'react'
import { FolderOpen } from 'lucide-react'
import { isKeptVoice, keepsSound } from '../../../../shared/meetings'
import type { Attachment } from '../../../../shared/types'
import { useLanguage } from '../../language'
import { useOpenChat } from '../chat/conversation'
import { OpenAsSheet } from './OpenAsSheet'
import { PagedText } from './PagedText'
import { PdfPages } from './PdfPages'
import { RedactedCopy } from './RedactedCopy'
import { AskPassage } from './AskPassage'
import { DocumentFind } from './DocumentFind'
import { SearchedText } from './SearchedText'
import { SpokenText } from './SpokenText'
import { ViewerFrame } from './ViewerFrame'
import { MarkingContext, useMarks } from './marking'
import { ListenableDocument } from './ListenableDocument'
import { ListenBar } from './ListenBar'
import { ListenButton } from './ListenButton'
import { MarksBar } from './MarksBar'
import { SaveMarked } from './SaveMarked'
import { hasPicked, pickedPdf } from '../../pickedPdfs'

/** Which attachment of which message; `find` is what to look for once it is open. */
export type AttachmentPlace = { messageId: string; index: number; doc: Attachment; page?: number; find?: string }

/**
 * One document of a message: the pages of a PDF still on the computer, or picked on this phone, otherwise the text Fioca read, by
 * chapters for a book.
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
    doc.nome.toLowerCase().endsWith('.pdf') && ((doc.originalPath && window.lume.originals) || hasPicked(doc))
      ? undefined
      : null
  )
  const [gone, setGone] = useState(false)
  const originals = window.lume.originals
  // The sound of a meeting or of voice notes is only on this computer, and only in its window.
  const spoken = Boolean(doc.times?.length && doc.originalPath && window.lume.meetings && keepsSound(doc.nome))

  useEffect(() => {
    // Nothing to read: there were never pages to draw.
    if (pages !== undefined) return
    const file = originals ? originals.read(chatId, messageId, index) : pickedPdf(doc)
    file.then(setPages, () => setPages(null))
  }, [chatId, messageId, index, originals, pages, doc])
  const marking = useMarks(pages ? { chatId, messageId, index, doc, data: pages } : null)

  /** Opens the folder of the file, or says it is not there any more. */
  async function show() {
    if (!(await originals?.show(chatId, messageId, index))) setGone(true)
  }

  return (
    <MarkingContext value={marking}>
      <ListenableDocument
        doc={spoken ? null : { name: doc.nome, text: doc.testo, cut: doc.tagliato, page: place.page }}
      >
        <DocumentFind words={place.find}>
          <ViewerFrame title={doc.nome} onClose={onClose}>
            <div className="flex flex-wrap items-center gap-3 px-4 py-2 text-sm empty:hidden">
              <OpenAsSheet doc={doc} onOpen={onClose} />
              <RedactedCopy doc={doc} />
              <SaveMarked />
              <ListenButton />
              {originals && doc.originalPath && !isKeptVoice(doc.originalPath) && (
                <button type="button" onClick={() => void show()} className="btn btn-outline gap-2">
                  <FolderOpen size={15} aria-hidden="true" />
                  {labels.show}
                </button>
              )}
              {gone && <span className="text-white/70">{labels.gone}</span>}
            </div>
            {pages ? (
              <PdfPages data={pages} startPage={place.page} doc={doc} />
            ) : (
              pages === null && (
                <div className="min-h-0 flex-1 overflow-y-auto px-4 py-3">
                  <p className="mx-auto mb-3 max-w-2xl text-xs text-white/70">{labels.textOnly}</p>
                  {spoken ? (
                    <SpokenText place={place} />
                  ) : (
                    <div data-quotable>
                      <SearchedText>
                        {/\.epub$/i.test(doc.nome) || /^\[pagina \d/m.test(doc.testo) ? (
                          <PagedText text={doc.testo} page={place.page} />
                        ) : (
                          <p
                            data-part={0}
                            className="selezionabile mx-auto max-w-2xl whitespace-pre-wrap text-sm leading-6"
                          >
                            {doc.testo}
                          </p>
                        )}
                      </SearchedText>
                    </div>
                  )}
                </div>
              )
            )}
            <ListenBar />
            <MarksBar />
            {!spoken && <AskPassage name={doc.nome} onClose={onClose} />}
          </ViewerFrame>
        </DocumentFind>
      </ListenableDocument>
    </MarkingContext>
  )
}

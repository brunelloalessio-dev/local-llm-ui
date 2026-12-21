import { useState } from 'react'
import type { Attachment } from '../../../../shared/types'
import { useLanguage } from '../../language'
import { copyText } from '../chat/share'
import { DocumentFind } from './DocumentFind'
import { SearchedText } from './SearchedText'
import { ViewerFrame } from './ViewerFrame'

/**
 * The text Fioca read from a document that is still in the message box, such as the words of a voice note.
 *
 * @param props.doc the attachment
 * @param props.onClose closes the viewer
 * @returns the viewer, with a button that copies the text
 */
export function DraftDocument({ doc, onClose }: { doc: Attachment; onClose: () => void }) {
  const { chat: labels, casella } = useLanguage().testi
  const [copied, setCopied] = useState(false)
  return (
    <DocumentFind>
      <ViewerFrame title={doc.nome} onClose={onClose}>
        <div className="min-h-0 flex-1 overflow-y-auto px-4 py-3">
          <div className="mx-auto max-w-2xl">
            <button type="button" className="btn btn-outline mb-3" onClick={() => setCopied(copyText(doc.testo))}>
              {copied ? labels.copied : casella.copyDocument}
            </button>
            <SearchedText>
              <p className="selezionabile whitespace-pre-wrap text-sm leading-6">{doc.testo}</p>
            </SearchedText>
          </div>
        </div>
      </ViewerFrame>
    </DocumentFind>
  )
}

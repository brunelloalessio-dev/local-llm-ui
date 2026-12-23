import { useEffect, useState } from 'react'
import { useLanguage } from '../../language'
import type { ProjectDocumentPlace } from '../chat/useCitation'
import { PROJECT_DOCUMENT_CHARS } from '../../../../shared/limits'
import { PagedText } from './PagedText'
import { RedactedCopy } from './RedactedCopy'
import { ListenableDocument } from './ListenableDocument'
import { ListenBar } from './ListenBar'
import { ListenButton } from './ListenButton'
import { DocumentFind } from './DocumentFind'
import { SearchedText } from './SearchedText'
import { ViewerFrame } from './ViewerFrame'

/**
 * The text Fioca kept of a project document, opened at the page an answer cites. Only the window has
 * it: the text is asked to the computer, never sent on the home network.
 *
 * @param props.place the project, the document and the page
 * @param props.onClose closes the viewer
 * @returns the viewer
 */
export function ProjectDocumentViewer({ place, onClose }: { place: ProjectDocumentPlace; onClose: () => void }) {
  const labels = useLanguage().testi.chat.viewer
  const read = window.lume.projectDocs?.read
  // undefined while reading; null when the document is not there any more.
  const [text, setText] = useState<string | null | undefined>(read ? undefined : null)
  const { projectId, name, page } = place

  useEffect(() => {
    let live = true
    read?.(projectId, name).then(
      (value) => live && setText(value),
      () => live && setText(null)
    )
    return () => {
      live = false
    }
  }, [read, projectId, name])

  return (
    <ListenableDocument doc={text ? { name, text, cut: text.length >= PROJECT_DOCUMENT_CHARS, page } : null}>
      <DocumentFind words={place.find}>
        <ViewerFrame title={name} onClose={onClose}>
          <div className="min-h-0 flex-1 overflow-y-auto px-4 py-3">
            <p className="mx-auto mb-3 max-w-2xl text-xs text-white/70">
              {text === null ? labels.gone : labels.textOnly}
            </p>
            {text && (
              <div className="mb-3 flex flex-wrap justify-center gap-2">
                <ListenButton />
                <RedactedCopy doc={{ nome: name, testo: text, tagliato: text.length >= PROJECT_DOCUMENT_CHARS }} />
              </div>
            )}
            {text && (
              <SearchedText>
                <PagedText text={text} page={page} />
              </SearchedText>
            )}
          </div>
          <ListenBar />
        </ViewerFrame>
      </DocumentFind>
    </ListenableDocument>
  )
}

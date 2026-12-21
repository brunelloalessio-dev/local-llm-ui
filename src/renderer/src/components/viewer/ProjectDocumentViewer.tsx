import { useEffect, useRef, useState } from 'react'
import { textPages } from '../../../../shared/documentCitations'
import { useLanguage } from '../../language'
import type { ProjectDocumentPlace } from '../chat/useCitation'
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
  const cited = useRef<HTMLElement | null>(null)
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

  useEffect(() => {
    // Once the text is drawn, the cited page comes to the top.
    if (text) cited.current?.scrollIntoView({ block: 'start' })
  }, [text])

  return (
    <ViewerFrame title={name} onClose={onClose}>
      <div className="min-h-0 flex-1 overflow-y-auto px-4 py-3">
        <p className="mx-auto mb-3 max-w-2xl text-xs text-white/70">{text === null ? labels.gone : labels.textOnly}</p>
        {text &&
          textPages(text).map((part, index) => (
            <section
              key={index}
              ref={page !== null && part.page === page ? cited : undefined}
              className={`mx-auto mb-3 max-w-2xl rounded-lg px-3 py-2 ${page !== null && part.page === page ? 'bg-white/5' : ''}`}
            >
              {part.page !== null && <h3 className="mb-1 text-xs font-semibold">{labels.pageShort(part.page)}</h3>}
              <p className="selezionabile whitespace-pre-wrap text-sm leading-6">{part.text}</p>
            </section>
          ))}
      </div>
    </ViewerFrame>
  )
}

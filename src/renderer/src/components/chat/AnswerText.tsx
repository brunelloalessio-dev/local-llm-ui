import { MarkdownView } from './MarkdownView'
import { CitationContext } from './citations'
import { useCitation } from './useCitation'
import { DocumentViewer } from '../viewer/DocumentViewer'
import { ProjectDocumentViewer } from '../viewer/ProjectDocumentViewer'

/**
 * The text of an answer. When it cites pages of a PDF that is still on the computer, or of a project
 * document its search found, «[pagina N]» is a small button that opens the document at that page.
 *
 * @param props.messageId the answer
 * @param props.text the Markdown
 * @param props.streaming true while it is still being written
 * @returns the formatted answer and, when opened, the viewer
 */
export function AnswerText({ messageId, text, streaming }: { messageId: string; text: string; streaming: boolean }) {
  const citation = useCitation(messageId)
  return (
    <CitationContext.Provider value={citation.open}>
      <MarkdownView text={text} streaming={streaming} />
      {citation.opened?.kind === 'attachment' && (
        <DocumentViewer place={citation.opened.place} onClose={citation.close} />
      )}
      {citation.opened?.kind === 'project' && (
        <ProjectDocumentViewer place={citation.opened.place} onClose={citation.close} />
      )}
    </CitationContext.Provider>
  )
}

import { FileText, X } from 'lucide-react'
import type { ProjectDocumentInfo } from '../../../../shared/projectDocuments'
import { useLanguage } from '../../language'
import { Hint } from '../common/Hint'

/**
 * One document of a project: its name, length and day, and in the window a button that removes it
 * after a confirmation.
 *
 * @param props.document the document, without its text
 * @param props.onRemove removes it; missing on other devices, which only see the list
 * @param props.onReview opens the review of a book; missing for a document without chapters
 * @returns the list item
 */
export function ProjectDocumentRow(props: {
  document: ProjectDocumentInfo
  onRemove?: () => void
  onReview?: () => void
}) {
  const { document, onRemove, onReview } = props
  const { lingua, testi } = useLanguage()
  const texts = testi.projectDocuments
  const { open, openOf } = testi.bookReview
  const day = new Date(document.addedAt).toLocaleDateString(lingua, { day: 'numeric', month: 'short' })
  return (
    <li className="flex items-center gap-2 py-1.5">
      <FileText size={16} strokeWidth={1.75} className="shrink-0" aria-hidden />
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm">{document.name}</span>
        <span className="block text-xs text-white/70">{texts.size(document.chars, day)}</span>
      </span>
      {onReview && (
        <button
          type="button"
          aria-label={openOf(document.name)}
          onClick={onReview}
          className="btn btn-outline shrink-0"
        >
          {open}
        </button>
      )}
      {onRemove && (
        <Hint text={texts.remove(document.name)}>
          <button
            type="button"
            aria-label={texts.remove(document.name)}
            onClick={() => {
              if (window.confirm(texts.confirmRemove(document.name))) onRemove()
            }}
            className="btn btn-icon btn-ghost shrink-0"
          >
            <X size={16} />
          </button>
        </Hint>
      )}
    </li>
  )
}

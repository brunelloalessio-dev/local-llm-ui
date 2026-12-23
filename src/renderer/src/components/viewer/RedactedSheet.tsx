import { useMemo } from 'react'
import { docxFromMarkdown } from '../../../../shared/office/docxWrite'
import { redactedCopy, type CoveredKind } from '../../../../shared/redactedCopy'
import type { Attachment } from '../../../../shared/types'
import { useLanguage } from '../../language'
import { DragHint } from '../common/DragHint'
import { saveFile } from '../common/saveFile'
import { DocumentFindContext } from './useDocumentFind'
import { ViewerFrame } from './ViewerFrame'

const DOCX = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'

/**
 * The copy to read over before saving it (proposal A of 23/12/2026): what was covered, a warning that something may
 * have slipped through, and the text as it will be saved, in a new Word file.
 *
 * @param props.doc the document: its name, the text Fioca read from it and whether that was cut
 * @param props.onClose closes the window
 * @returns the window
 */
export function RedactedSheet({ doc, onClose }: { doc: Attachment; onClose: () => void }) {
  const { nome: name, testo: text } = doc
  const words = useLanguage().testi.chat.redacted
  const copy = useMemo(() => redactedCopy(text), [text])
  const kinds = (['IBAN', 'CF', 'EMAIL', 'TEL'] satisfies CoveredKind[])
    .map((kind) => ({ kind, values: copy.covered.filter((item) => item.kind === kind) }))
    .filter(({ values }) => values.length)
  const fileName = `${name.replace(/\.[^.]+$/, '')} - ${words.fileWord}.docx`
  const save = () => saveFile(docxFromMarkdown(copy.text), DOCX, fileName)
  return (
    // The search of the document behind is not for this window.
    <DocumentFindContext.Provider value={null}>
      <ViewerFrame title={words.title} onClose={onClose}>
        <div className="min-h-0 flex-1 overflow-y-auto px-4 py-3">
          <div className="mx-auto max-w-2xl">
            {kinds.length === 0 ? (
              <p className="text-sm">{words.none}</p>
            ) : (
              <ul className="selezionabile space-y-1 text-sm leading-6" aria-label={words.covered}>
                {kinds.map(({ kind, values }) => (
                  <li key={kind}>
                    <span className="font-semibold">{words.kinds[kind](values.length)}</span>{' '}
                    <span className="break-words text-white/70">{values.map(({ value }) => value).join(' · ')}</span>
                  </li>
                ))}
              </ul>
            )}
            <p className="mt-2 text-sm text-amber-100/80">{words.warning}</p>
            {doc.tagliato && <p className="text-sm text-amber-100/80">{words.cut}</p>}
            <p className="selezionabile mt-3 whitespace-pre-wrap border-t border-white/10 pt-3 text-sm leading-6">
              {copy.text}
            </p>
          </div>
        </div>
        <div className="flex justify-center border-t border-white/10 px-4 py-2">
          <DragHint name={fileName} content={() => docxFromMarkdown(copy.text)}>
            <button type="button" onClick={save} className="btn btn-solid btn-lg">
              {words.save}
            </button>
          </DragHint>
        </div>
      </ViewerFrame>
    </DocumentFindContext.Provider>
  )
}

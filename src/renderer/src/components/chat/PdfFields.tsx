import { ChevronDown } from 'lucide-react'
import { useLanguage } from '../../language'
import { PdfFieldRow } from './PdfFieldRow'
import { usePdfCardState } from './usePdfCard'

/**
 * The form on the PDF card: first the fields the model filled, then the others behind a line that opens them.
 * No props: it reads the state of the card.
 *
 * @returns the fields
 */
export function PdfFields() {
  const words = useLanguage().testi.pdf
  const { fields } = usePdfCardState()
  const others = fields.filter((field) => !field.proposed)
  return (
    <div className="mt-3 max-h-96 space-y-3 overflow-y-auto p-px">
      {fields
        .filter((field) => field.proposed)
        .map((field) => (
          <PdfFieldRow key={field.name} field={field} />
        ))}
      {others.length > 0 && (
        <details className="group/others">
          <summary className="flex min-h-9 cursor-pointer items-center gap-1.5 text-sm">
            <ChevronDown size={14} className="group-open/others:rotate-180" aria-hidden="true" />
            {words.otherFields(others.length)}
          </summary>
          <div className="mt-2 space-y-3">
            {others.map((field) => (
              <PdfFieldRow key={field.name} field={field} />
            ))}
          </div>
        </details>
      )}
    </div>
  )
}

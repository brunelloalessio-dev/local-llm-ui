import { PDF_FIELD_TEXT_MAX } from '../../../../shared/limits'
import type { PdfField } from '../../../../shared/pdfCard'
import { useLanguage } from '../../language'
import { ChoiceNameContext } from '../common/choiceName'
import { Select } from '../common/Select'
import { usePdfCardState } from './usePdfCard'

/**
 * One field of the form on the PDF card, with the value that will be written: it can be corrected here.
 *
 * @param props.field the field
 * @returns a text, a tick or a menu, as in the form
 */
export function PdfFieldRow({ field }: { field: PdfField }) {
  const { write } = usePdfCardState()
  const words = useLanguage().testi.pdf
  if (field.kind === 'check')
    return (
      <label className="flex min-h-9 items-center gap-3 text-sm">
        <input
          type="checkbox"
          className="size-4 shrink-0"
          checked={field.value === 'on'}
          onChange={(event) => write(field.name, event.target.checked ? 'on' : '')}
        />
        <span className="min-w-0 break-words">{field.name}</span>
      </label>
    )
  if (field.kind === 'choice')
    return (
      <div>
        <span className="mb-1 block break-words text-xs text-white/70">{field.name}</span>
        <ChoiceNameContext.Provider value={{ label: field.name }}>
          <Select
            value={field.value}
            options={[['', words.empty], ...(field.options ?? []).map((option): [string, string] => [option, option])]}
            onChange={(value) => write(field.name, value)}
          />
        </ChoiceNameContext.Provider>
      </div>
    )
  return (
    <label className="block">
      <span className="mb-1 block break-words text-xs text-white/70">{field.name}</span>
      <input
        value={field.value}
        maxLength={PDF_FIELD_TEXT_MAX}
        onChange={(event) => write(field.name, event.target.value)}
        className="field"
      />
    </label>
  )
}

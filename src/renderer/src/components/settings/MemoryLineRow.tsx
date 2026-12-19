import { useState } from 'react'
import { Pencil, X } from 'lucide-react'
import { useLanguage } from '../../language'
import { Hint } from '../common/Hint'
import { isOnServer } from './settingsState'

/**
 * One line of what Fioca remembers. On the computer it can be corrected in place or taken away;
 * from the phone it is only read.
 *
 * @param props.line the line as the note has it
 * @param props.onChange receives the new text, or an empty one to take the line away
 * @returns the row
 */
export function MemoryLineRow({ line, onChange }: { line: string; onChange: (next: string) => void }) {
  const t = useLanguage().testi.impostazioni.memoria
  const [draft, setDraft] = useState<string | null>(null)
  const editable = isOnServer()

  if (draft !== null)
    return (
      <li className="flex flex-wrap items-center gap-2 py-1">
        <input
          className="field min-w-0 flex-1"
          value={draft}
          autoFocus
          aria-label={t.correggi}
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter') {
              onChange(draft)
              setDraft(null)
            }
          }}
        />
        <button
          type="button"
          className="btn btn-outline"
          onClick={() => {
            onChange(draft)
            setDraft(null)
          }}
        >
          {t.fatto}
        </button>
        <button type="button" className="btn btn-ghost" onClick={() => setDraft(null)}>
          {t.annulla}
        </button>
      </li>
    )
  return (
    <li className="flex min-h-9 items-center gap-1 text-sm">
      <span className="selezionabile min-w-0 flex-1 break-words py-1">{line}</span>
      {editable && (
        <>
          <Hint text={t.correggi}>
            <button type="button" className="btn-icon" aria-label={t.correggi} onClick={() => setDraft(line)}>
              <Pencil size={15} />
            </button>
          </Hint>
          <Hint text={t.togliRiga}>
            <button type="button" className="btn-icon" aria-label={t.togliRiga} onClick={() => onChange('')}>
              <X size={16} />
            </button>
          </Hint>
        </>
      )}
    </li>
  )
}

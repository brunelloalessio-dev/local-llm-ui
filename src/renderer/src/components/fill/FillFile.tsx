import { FileText } from 'lucide-react'
import { useLanguage } from '../../language'

/**
 * One of the two files: its name with «Change», or the button that picks it.
 *
 * @param props.name the file picked, if any
 * @param props.choose what the button says without one
 * @param props.onPick opens the dialog of the system
 * @returns the row
 */
export function FillFile({ name, choose, onPick }: { name?: string; choose: string; onPick: () => void }) {
  const words = useLanguage().testi.fill
  if (!name)
    return (
      <button type="button" className="btn btn-outline" onClick={onPick}>
        {choose}
      </button>
    )
  return (
    <div className="flex items-center gap-2">
      <FileText size={16} className="shrink-0" aria-hidden="true" />
      <span className="min-w-0 flex-1 truncate">{name}</span>
      <button type="button" className="btn btn-ghost" aria-label={`${words.another}: ${name}`} onClick={onPick}>
        {words.another}
      </button>
    </div>
  )
}

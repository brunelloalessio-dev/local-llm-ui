import { Folder } from 'lucide-react'
import { useLanguage } from '../../language'

/**
 * One of the two folders, with the button that changes it.
 *
 * @param props.label which one
 * @param props.name its name, already written
 * @param props.onChange opens the dialog of the system; missing while files are read or moved
 * @returns the row
 */
export function TidyFolder({ label, name, onChange }: { label: string; name: string; onChange?: () => void }) {
  const words = useLanguage().testi.tidy
  return (
    <div className="flex items-center gap-2">
      <Folder size={16} className="shrink-0" aria-hidden="true" />
      <span className="min-w-0 flex-1">
        <span className="block text-xs text-white/70">{label}</span>
        <span className="block break-words">{name}</span>
      </span>
      <button
        type="button"
        className="btn btn-ghost"
        aria-label={`${words.change}: ${label}`}
        disabled={!onChange}
        onClick={onChange}
      >
        {words.change}
      </button>
    </div>
  )
}

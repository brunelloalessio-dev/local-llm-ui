import { Library } from 'lucide-react'
import { useLanguage } from '../../language'
import { HEAD_ENTRY } from '../sidebar/menuStyles'
import { showKept } from './keptStore'

/**
 * The sidebar entry that opens the collection of kept things.
 *
 * @returns the button
 */
export function KeptButton() {
  const { testi } = useLanguage()
  return (
    <button type="button" onClick={() => showKept(true)} className={HEAD_ENTRY}>
      <Library size={16} strokeWidth={1.75} />
      <span className="truncate">{testi.kept.menu}</span>
    </button>
  )
}

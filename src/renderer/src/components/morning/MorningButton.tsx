import { Sunrise } from 'lucide-react'
import { useLanguage } from '../../language'
import { HEAD_ENTRY } from '../sidebar/menuStyles'
import { showMorning } from './morningStore'

/**
 * The sidebar entry that opens the morning sheet. Only in the window: the Calendar and the documents do not travel.
 *
 * @returns the button, or nothing on another device
 */
export function MorningButton() {
  const { testi } = useLanguage()
  if (!window.lume.morning) return null
  return (
    <button type="button" onClick={() => showMorning(true)} className={HEAD_ENTRY}>
      <Sunrise size={16} strokeWidth={1.75} />
      <span className="truncate">{testi.morning.menu}</span>
    </button>
  )
}

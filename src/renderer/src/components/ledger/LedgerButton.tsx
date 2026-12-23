import { Wallet } from 'lucide-react'
import { useLanguage } from '../../language'
import { HEAD_ENTRY } from '../sidebar/menuStyles'
import { showLedger } from './ledgerStore'

/**
 * The sidebar entry that opens what was spent and bought. Only in the window: what the documents say does not travel.
 *
 * @returns the button, or nothing on another device
 */
export function LedgerButton() {
  const { testi } = useLanguage()
  if (!window.lume.ledger) return null
  return (
    <button type="button" onClick={() => showLedger(true)} className={HEAD_ENTRY}>
      <Wallet size={16} strokeWidth={1.75} />
      <span className="truncate">{testi.ledger.menu}</span>
    </button>
  )
}

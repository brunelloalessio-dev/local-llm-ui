import type { ReactNode } from 'react'
import { ChevronUp, Settings } from 'lucide-react'
import { useLanguage } from '../../language'
import { Hint } from '../common/Hint'
import { useFooter } from './sidebarState'

/**
 * The bottom of the sidebar on a phone, in one row: the state of the model, which opens the rest of
 * the footer, and the settings.
 *
 * @param props.open - whether the rest is shown
 * @param props.onToggle - shows or hides it
 * @param props.children - the dot and the words of the state
 * @returns the row
 */
export function PhoneStatusRow({
  open,
  onToggle,
  children
}: {
  open: boolean
  onToggle: () => void
  children: ReactNode
}) {
  const labels = useLanguage().testi.barra
  const { onOpenSettings } = useFooter()
  return (
    <div className="flex items-center gap-2 md:hidden">
      <button
        type="button"
        aria-expanded={open}
        onClick={onToggle}
        className="flex min-h-11 min-w-0 flex-1 items-center gap-2 rounded-lg px-2 text-left text-sm text-white"
      >
        {/* ! Not role="status": inside a button it hides its words from the name of the button. */}
        <span aria-live="polite" className="contents">
          {children}
        </span>
        <ChevronUp size={14} className={`shrink-0 ${open ? 'rotate-180' : ''}`} aria-hidden="true" />
      </button>
      <Hint text={labels.impostazioni}>
        <button type="button" aria-label={labels.impostazioni} onClick={onOpenSettings} className="btn-icon">
          <Settings size={18} strokeWidth={1.75} />
        </button>
      </Hint>
    </div>
  )
}

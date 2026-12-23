import { PanelLeft } from 'lucide-react'
import { useLanguage } from '../../language'
import { Hint } from '../common/Hint'
import { commandKeys } from '../common/shortcutKeys'
import { toggleSidebar, useSidebarHidden } from './sidebarHiddenStore'

/**
 * Brings the sidebar back, from the bar above the chat, for who does not remember the keys. With no props.
 *
 * @returns the button while the sidebar is put away, nothing otherwise
 */
export function ShowSidebarButton() {
  const label = useLanguage().testi.barra.mostraBarra
  if (!useSidebarHidden()) return null
  // On the Mac the three buttons of the window sit in this corner, over the page.
  const corner = /Mac/.test(navigator.platform) && window.lume.kind !== 'remote' ? 'ml-20' : 'ml-3'
  return (
    <Hint text={label} keys={commandKeys('B')}>
      <button
        type="button"
        onClick={toggleSidebar}
        aria-label={label}
        className={`app-no-drag press grid h-9 w-9 shrink-0 place-items-center rounded-full text-white hover:bg-white/10 ${corner}`}
      >
        <PanelLeft size={18} />
      </button>
    </Hint>
  )
}

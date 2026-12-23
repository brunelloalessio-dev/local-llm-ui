import type { ReactNode } from 'react'
import { useWindowCommand } from '../common/useWindowCommand'
import { toggleSidebar, useSidebarHidden } from './sidebarHiddenStore'

/**
 * The sidebar container. On a wide screen it sits beside the chat; on a narrow one it lies under the
 * chat, which moves away to show it (`ChatStage`). The movement is all in `styles/phone.css`.
 * On a wide screen a key puts it away and back; it stays mounted, because the quick jump lives inside it.
 *
 * @param props.open - whether the menu is open on a narrow screen
 * @param props.children - the sidebar
 * @returns the container
 */
export function MenuDrawer({ open, children }: { open: boolean; children: ReactNode }) {
  const narrow = window.matchMedia('(max-width: 767px)').matches
  const away = useSidebarHidden()
  // On a narrow window it would change nothing now, and surprise when the window is wide again.
  useWindowCommand('sidebar', () => {
    if (window.matchMedia('(min-width: 768px)').matches) toggleSidebar()
  })
  return (
    <div
      className={`phone-drawer md:static ${away ? 'md:hidden' : 'md:flex'}`}
      aria-hidden={narrow ? !open : undefined}
      inert={narrow && !open}
    >
      {children}
    </div>
  )
}

import type { ReactNode } from 'react'

/**
 * The sidebar container. On a wide screen it sits beside the chat; on a narrow one it lies under the
 * chat, which moves away to show it (`ChatStage`). The movement is all in `styles/phone.css`.
 *
 * @param props.open - whether the menu is open on a narrow screen
 * @param props.children - the sidebar
 * @returns the container
 */
export function MenuDrawer({ open, children }: { open: boolean; children: ReactNode }) {
  const narrow = window.matchMedia('(max-width: 767px)').matches
  return (
    <div className="phone-drawer md:static md:flex" aria-hidden={narrow ? !open : undefined} inert={narrow && !open}>
      {children}
    </div>
  )
}

import type { ReactNode } from 'react'
import { useLanguage } from '../../language'

/**
 * The sidebar container. On a wide screen it sits beside the chat; on a narrow one it is a drawer
 * that follows the finger, with a dark shade behind it that closes it when tapped.
 *
 * @param props.position - `menu` is true when the drawer is open; `drag` is how far it is open
 *   (0 to 1) while the finger moves it, otherwise null
 * @param props.onClose - closes the drawer
 * @param props.children - the sidebar
 */
export function MenuDrawer({
  position,
  onClose,
  children
}: {
  position: { menu: boolean; drag: number | null }
  onClose: () => void
  children: ReactNode
}) {
  const { testi } = useLanguage()
  const { menu, drag } = position
  // `openness` goes from 0, closed, to 1, open.
  const narrow = window.matchMedia('(max-width: 767px)').matches
  const openness = narrow ? (drag ?? (menu ? 1 : 0)) : 1
  const dragging = drag != null ? 'is-dragging' : ''
  return (
    <>
      <button
        type="button"
        className={`phone-shade md:hidden ${dragging}`}
        style={{ opacity: openness, pointerEvents: openness > 0 ? 'auto' : 'none' }}
        aria-label={testi.chat.closeChats}
        tabIndex={openness > 0 ? 0 : -1}
        onClick={onClose}
      />
      <div
        className={`phone-drawer md:static md:inset-auto md:z-auto md:flex ${dragging}`}
        style={
          narrow
            ? { transform: `translateX(${(openness - 1) * 100}%)`, pointerEvents: openness > 0 ? 'auto' : 'none' }
            : undefined
        }
        aria-hidden={narrow ? openness === 0 : undefined}
      >
        {children}
      </div>
    </>
  )
}

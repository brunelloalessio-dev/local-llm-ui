import type { ReactNode } from 'react'
import { useLanguage } from '../language'
import { useReadyFrame } from './appFrame'

/**
 * The chat, with its sheets' place: on a narrow screen it moves aside and shrinks to show the menu
 * under it, and a tap on what is left of it closes the menu.
 *
 * @param props.children - the chat
 * @returns the stage
 */
export function ChatStage({ children }: { children: ReactNode }) {
  const { menu, setMenu } = useReadyFrame()
  const { testi } = useLanguage()
  return (
    <div className="phone-stage flex min-w-0 flex-1">
      {children}
      <button
        type="button"
        className="phone-shade md:hidden"
        aria-label={testi.chat.closeChats}
        tabIndex={menu ? 0 : -1}
        onClick={() => setMenu(false)}
      />
    </div>
  )
}

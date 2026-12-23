import { useEffect } from 'react'
import type { Command } from '../../../../shared/types'
import { useLatest } from '../../app/useLatest'
import { isScreenLocked } from './screenLock'

/**
 * Whether something lies over the chat: a window, or a panel that on a narrow window is laid on top of it
 * (it carries `data-over-chat`, and is `fixed` only then).
 *
 * @returns true while the chat is not in sight
 */
function isChatCovered(): boolean {
  if (document.querySelector('[role="dialog"], .sheet-panel, .palette-panel')) return true
  return [...document.querySelectorAll('[data-over-chat]')].some(
    (panel) => getComputedStyle(panel).position === 'fixed'
  )
}

/**
 * Listens to one command of the app's menu, which is also how its keys arrive. In a browser there is no
 * menu, so nothing ever comes. While the screen is locked or the chat is covered it stays quiet: what the
 * command would change is not in sight.
 *
 * @param command the one to listen to
 * @param run what to do; null when now there is nothing to do
 * @example useWindowCommand('web', busy ? null : () => onWebSearch(!on))
 */
export function useWindowCommand(command: Command, run: (() => void) | null): void {
  const latest = useLatest(run)
  // ! Every answer of a chat calls this: only the one with something to do listens, or they would be hundreds.
  const listening = run !== null
  useEffect(() => {
    if (!listening) return
    return window.lume.onCommand((asked) => {
      if (asked === command && !isScreenLocked() && !isChatCovered()) latest.current?.()
    })
  }, [command, latest, listening])
}

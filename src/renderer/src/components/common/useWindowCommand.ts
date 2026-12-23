import { useEffect } from 'react'
import type { Command } from '../../../../shared/types'
import { useLatest } from '../../app/useLatest'
import { isScreenLocked } from './screenLock'

/**
 * Listens to one command of the app's menu, which is also how its keys arrive. In a browser there is no
 * menu, so nothing ever comes. While the screen is locked or a sheet is open it stays quiet: what the
 * command would change is not in sight.
 *
 * @param command the one to listen to
 * @param run what to do; null when now there is nothing to do
 * @example useWindowCommand('web', busy ? null : () => onWebSearch(!on))
 */
export function useWindowCommand(command: Command, run: (() => void) | null): void {
  const latest = useLatest(run)
  useEffect(
    () =>
      window.lume.onCommand((asked) => {
        if (asked !== command || isScreenLocked()) return
        if (document.querySelector('.sheet-panel, .palette-panel')) return
        latest.current?.()
      }),
    [command, latest]
  )
}

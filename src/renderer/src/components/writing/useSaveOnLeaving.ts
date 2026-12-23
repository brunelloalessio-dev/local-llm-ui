// The last words typed are saved before the message that asks about them, and when the sheet or the window goes.
import { useEffect } from 'react'
import type { writingSaver } from './writingSaver'
import { onSaveWriting } from './writingStore'

/**
 * Saves at once at every moment the pause after typing would be too late.
 *
 * @param saver what saves the open text; the same for as long as it is open
 */
export function useSaveOnLeaving(saver: ReturnType<typeof writingSaver>): void {
  useEffect(() => {
    const flush = () => void saver.flush()
    const leave = () => document.visibilityState === 'hidden' && flush()
    const undo = onSaveWriting(async () => {
      await saver.flush()
      return saver.session.id
    })
    document.addEventListener('visibilitychange', leave)
    window.addEventListener('pagehide', flush)
    return () => {
      undo()
      document.removeEventListener('visibilitychange', leave)
      window.removeEventListener('pagehide', flush)
      flush()
    }
  }, [saver])
}

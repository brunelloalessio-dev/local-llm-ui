import { useEffect } from 'react'
import { stopReading } from '../../readAloud'
import { useScreenLocked } from '../common/screenLock'

/**
 * Under the lock screen nobody is there: the voice stops when it comes down, and who listens looks at the answer.
 *
 * @returns whether the screen is locked
 */
export function useLockedQuiet(): boolean {
  const locked = useScreenLocked()
  useEffect(() => {
    if (locked) stopReading()
  }, [locked])
  return locked
}

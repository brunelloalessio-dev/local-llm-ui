import { useEffect, useState } from 'react'

/**
 * The current time, kept in state: a render stays pure, and what depends on the clock is redrawn.
 *
 * @param every milliseconds between two readings
 * @returns the time of the last reading, as from `Date.now()`
 * @example const now = useNow(60_000)
 */
export function useNow(every: number): number {
  const [now, setNow] = useState(Date.now)
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), every)
    return () => window.clearInterval(timer)
  }, [every])
  return now
}

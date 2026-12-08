import { useEffect, useState } from 'react'

// Outside the components: switching chat and coming back does not restart the count.
const startTimes = new Map<string, number>()

/**
 * The seconds spent so far on an answer.
 *
 * @param props.messageId id of the answer
 * @returns the counter, or null during the first second
 */
export function ElapsedSeconds({ messageId }: { messageId: string }) {
  const [now, setNow] = useState(Date.now)
  if (!startTimes.has(messageId)) startTimes.set(messageId, Date.now())
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000)
    return () => window.clearInterval(timer)
  }, [])
  const seconds = Math.floor((now - startTimes.get(messageId)!) / 1000)
  if (seconds < 1) return null
  return (
    <span className="shrink-0 text-xs tabular-nums text-white/40" aria-hidden="true">
      {seconds} s
    </span>
  )
}

import { useEffect, useState } from 'react'

// Outside the components: switching chat and coming back does not restart the count.
const partenze = new Map<string, number>()

/**
 * The seconds spent so far on an answer.
 *
 * @param props.messaggio id of the answer
 * @returns the counter, or null during the first second
 */
export function Secondi({ messaggio }: { messaggio: string }) {
  const [adesso, setAdesso] = useState(Date.now)
  if (!partenze.has(messaggio)) partenze.set(messaggio, Date.now())
  useEffect(() => {
    const timer = window.setInterval(() => setAdesso(Date.now()), 1000)
    return () => window.clearInterval(timer)
  }, [])
  const secondi = Math.floor((adesso - partenze.get(messaggio)!) / 1000)
  if (secondi < 1) return null
  return (
    <span className="shrink-0 text-xs tabular-nums text-white/40" aria-hidden="true">
      {secondi} s
    </span>
  )
}

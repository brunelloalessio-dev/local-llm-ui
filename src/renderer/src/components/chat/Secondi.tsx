import { useEffect, useState } from 'react'

/** La chat è ancora tutta in italiano: questi testi cambiano lingua insieme al resto della schermata. */
/** Fuori dai componenti: cambiando chat e tornando il conto non riparte. */
const partenze = new Map<string, number>()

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

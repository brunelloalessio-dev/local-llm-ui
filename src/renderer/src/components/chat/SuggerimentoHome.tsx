import { useEffect, useState } from 'react'

export function SuggerimentoHome() {
  const [mostra, setMostra] = useState(false)

  useEffect(() => {
    const ios = /iPhone|iPad|iPod/.test(navigator.userAgent)
    const sola =
      window.matchMedia('(display-mode: standalone)').matches ||
      (navigator as Navigator & { standalone?: boolean }).standalone === true
    // Nel browser window.lume c'è già: è il ponte verso il computer.
    setMostra(ios && !sola && window.lume?.kind === 'remote')
  }, [])

  if (!mostra) return null
  return (
    <p className="bg-[#141414] px-4 py-2 text-center text-[12px] leading-4 text-white/55 md:hidden">
      I tasti di Safari spariscono se apri Fioca dall’icona sulla Home. Condividi, poi Aggiungi a Home.
    </p>
  )
}

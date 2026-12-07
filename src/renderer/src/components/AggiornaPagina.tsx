import { useEffect, useRef, useState } from 'react'
import { firmaRemota, rinfrescaCopia } from '../../../shared/pagina'

function firmePagina(): string {
  return [...document.querySelectorAll('script[src], link[rel="stylesheet"]')]
    .map((elemento) => elemento.getAttribute('src') || elemento.getAttribute('href') || '')
    .map((src) => src.match(/\/assets\/[^"'?\s]+/)?.[0] || '')
    .filter(Boolean)
    .sort()
    .join('|')
}

async function ricarica(segna?: string): Promise<void> {
  // Prima la copia che apre l'icona. A computer spento si resta con la pagina che c'è.
  if (!(await rinfrescaCopia(fetch))) return
  if (segna) sessionStorage.setItem('lume-pagina', segna)
  try {
    if ('serviceWorker' in navigator) {
      const registri = await navigator.serviceWorker.getRegistrations()
      await Promise.all(registri.map((registro) => registro.unregister()))
    }
    if ('caches' in window) {
      const chiavi = await caches.keys()
      await Promise.all(chiavi.map((chiave) => caches.delete(chiave)))
    }
  } catch {
    /* su http://lume.local non c'è un service worker */
  }
  const url = new URL(window.location.href)
  url.searchParams.set('v', String(Date.now()))
  window.location.replace(url.toString())
}

export function AggiornaPagina({ occupata }: { occupata: boolean }) {
  const [visibile, setVisibile] = useState(false)
  const occupataRef = useRef(occupata)
  occupataRef.current = occupata

  useEffect(() => {
    // Solo nel browser: lì window.lume c'è già, ed è il ponte verso il computer.
    if (window.lume?.kind !== 'remote') return
    let fermo = false
    let inCorso = false
    let rinnovata = false

    async function guarda() {
      if (fermo || inCorso || document.visibilityState === 'hidden') return
      const locale = firmePagina()
      if (!locale) return
      inCorso = true
      try {
        if ('serviceWorker' in navigator) {
          const registro = await navigator.serviceWorker.getRegistration()
          await registro?.update()
        }
        const remota = await firmaRemota(fetch)
        if (fermo || !remota) return
        if (remota === locale) {
          // Stessi file, ma la pagina può essere cambiata: si rinnova la copia, che così non scade.
          if (!rinnovata) rinnovata = await rinfrescaCopia(fetch)
          return
        }
        const gia = sessionStorage.getItem('lume-pagina')
        if (gia === remota || occupataRef.current) {
          setVisibile(true)
          return
        }
        await ricarica(remota)
      } catch {
        /* il Mac può essere spento: la pagina resta com'è */
      } finally {
        inCorso = false
      }
    }

    void guarda()
    const ogni = window.setInterval(() => void guarda(), 60_000)
    document.addEventListener('visibilitychange', guarda)
    window.addEventListener('pageshow', guarda)
    window.addEventListener('focus', guarda)
    return () => {
      fermo = true
      window.clearInterval(ogni)
      document.removeEventListener('visibilitychange', guarda)
      window.removeEventListener('pageshow', guarda)
      window.removeEventListener('focus', guarda)
    }
  }, [])

  if (!visibile) return null

  return (
    <div
      className="fixed inset-x-0 z-[60] flex justify-center px-3"
      style={{ top: 'calc(env(safe-area-inset-top) + 4.25rem)' }}
    >
      <button
        type="button"
        onClick={() => void ricarica()}
        className="tono rounded-full px-4 py-2 text-sm font-medium shadow-lg"
      >
        Aggiorna Lume
      </button>
    </div>
  )
}

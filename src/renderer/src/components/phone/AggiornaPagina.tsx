import { useEffect, useRef, useState } from 'react'
import { remoteSignature, refreshCopy } from '../../../../shared/pageCopy'

/**
 * Fingerprint of the page that is running: the names of its built scripts and styles.
 *
 * @returns the /assets/ paths, sorted and joined by |; empty if there are none (as in development)
 */
function firmePagina(): string {
  return [...document.querySelectorAll('script[src], link[rel="stylesheet"]')]
    .map((elemento) => elemento.getAttribute('src') || elemento.getAttribute('href') || '')
    .map((src) => src.match(/\/assets\/[^"'?\s]+/)?.[0] || '')
    .filter(Boolean)
    .sort()
    .join('|')
}

/**
 * Reloads / in a hidden frame, where nothing runs, and gives back its text.
 *
 * ! In Apple browsers do not refresh / with fetch: the new copy takes the place of the good one
 * ! and the icon stays black while the computer is off.
 *
 * @returns the HTML of the reloaded page; rejects after 15 seconds or on a browser error page
 */
function inUnRiquadro(): Promise<string> {
  return new Promise((fatto, fallito) => {
    const riquadro = document.createElement('iframe')
    riquadro.setAttribute('sandbox', 'allow-same-origin')
    riquadro.hidden = true
    /** Cancels the timeout and removes the frame. */
    const chiudi = () => {
      window.clearTimeout(scadenza)
      riquadro.onload = null
      riquadro.remove()
    }
    const scadenza = window.setTimeout(() => {
      chiudi()
      fallito(new Error('La pagina non arriva.'))
    }, 15_000)
    // The first load may come from the old copy: it is the reload that changes it.
    let ricaricata = false
    riquadro.onload = () => {
      try {
        if (!ricaricata) {
          ricaricata = true
          riquadro.contentWindow!.location.reload()
          return
        }
        const testo = riquadro.contentDocument!.documentElement.outerHTML
        chiudi()
        fatto(testo)
      } catch (errore) {
        // If the computer vanished halfway, the frame holds the browser error page.
        chiudi()
        fallito(errore)
      }
    }
    riquadro.src = '/'
    document.body.append(riquadro)
  })
}

/**
 * Renews the stored copy of the page that the home screen icon opens.
 *
 * @returns whether the copy was renewed
 */
const rinfresca = () => refreshCopy(fetch, navigator.vendor.startsWith('Apple') ? inUnRiquadro : undefined)

/**
 * Renews the stored copy, drops service workers and caches, then reloads the page.
 * Does nothing if the computer does not answer.
 *
 * @param segna fingerprint of the new page, remembered so that it is not reloaded in a loop
 */
async function ricarica(segna?: string): Promise<void> {
  // First the copy that the icon opens. With the computer off, keep the page there is.
  if (!(await rinfresca())) return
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
    /* on http://lume.local there is no service worker */
  }
  const url = new URL(window.location.href)
  url.searchParams.set('v', String(Date.now()))
  window.location.replace(url.toString())
}

/**
 * Keeps the web page up to date with the computer. It reloads by itself, or shows a button
 * when reloading would interrupt something.
 *
 * @param props.occupata true while a reload would lose something
 * @returns the update button, or nothing
 */
export function AggiornaPagina({ occupata }: { occupata: boolean }) {
  const [visibile, setVisibile] = useState(false)
  const occupataRef = useRef(occupata)
  occupataRef.current = occupata

  useEffect(() => {
    // Only in the browser: there window.lume already exists, and it is the bridge to the computer.
    if (window.lume?.kind !== 'remote') return
    let fermo = false
    let inCorso = false
    let rinnovata = false

    /** Compares the page with the computer's one; skipped if already running or hidden. */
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
        const remota = await remoteSignature(fetch)
        if (fermo || !remota) return
        if (remota === locale) {
          // Same files, but the page may have changed: renew the copy, so it does not expire.
          if (!rinnovata) rinnovata = await rinfresca()
          return
        }
        const gia = sessionStorage.getItem('lume-pagina')
        if (gia === remota || occupataRef.current) {
          setVisibile(true)
          return
        }
        await ricarica(remota)
      } catch {
        /* the computer may be off: the page stays as it is */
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
        Aggiorna Fioca
      </button>
    </div>
  )
}

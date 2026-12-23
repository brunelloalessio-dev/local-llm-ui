import { useEffect, useState } from 'react'
import { useLanguage } from '../../language'
import { useLatest } from '../../app/useLatest'
import { remoteSignature, refreshCopy } from '../../../../shared/pageCopy'

/**
 * Fingerprint of the page that is running: the names of its built scripts and styles.
 *
 * @returns the /assets/ paths, sorted and joined by |; empty if there are none (as in development)
 */
function pageSignature(): string {
  return [...document.querySelectorAll('script[src], link[rel="stylesheet"]')]
    .map((element) => element.getAttribute('src') || element.getAttribute('href') || '')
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
function loadInFrame(): Promise<string> {
  return new Promise((resolve, reject) => {
    const frame = document.createElement('iframe')
    frame.setAttribute('sandbox', 'allow-same-origin')
    frame.hidden = true
    /** Cancels the timeout and removes the frame. */
    const cleanUp = () => {
      window.clearTimeout(timeout)
      frame.onload = null
      frame.remove()
    }
    const timeout = window.setTimeout(() => {
      cleanUp()
      reject(new Error('La pagina non arriva.'))
    }, 15_000)
    // The first load may come from the old copy: it is the reload that changes it.
    let reloaded = false
    frame.onload = () => {
      try {
        if (!reloaded) {
          reloaded = true
          frame.contentWindow!.location.reload()
          return
        }
        const html = frame.contentDocument!.documentElement.outerHTML
        cleanUp()
        resolve(html)
      } catch (error) {
        // If the computer vanished halfway, the frame holds the browser error page.
        cleanUp()
        reject(error)
      }
    }
    frame.src = '/'
    document.body.append(frame)
  })
}

/**
 * Renews the stored copy of the page that the home screen icon opens.
 *
 * @returns whether the copy was renewed
 */
const refresh = () => refreshCopy(fetch, navigator.vendor.startsWith('Apple') ? loadInFrame : undefined)

/**
 * Renews the stored copy, drops service workers and caches, then reloads the page.
 * Does nothing if the computer does not answer.
 *
 * @param signature fingerprint of the new page, remembered so that it is not reloaded in a loop
 */
async function reload(signature?: string): Promise<void> {
  // First the copy that the icon opens. With the computer off, keep the page there is.
  if (!(await refresh())) return
  if (signature) sessionStorage.setItem('lume-pagina', signature)
  try {
    if ('serviceWorker' in navigator) {
      const registrations = await navigator.serviceWorker.getRegistrations()
      await Promise.all(registrations.map((registration) => registration.unregister()))
    }
    if ('caches' in window) {
      const keys = await caches.keys()
      await Promise.all(keys.map((key) => caches.delete(key)))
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
 * @param props.busy true while a reload would lose something
 * @returns the update button, or nothing
 */
export function PageUpdater({ busy }: { busy: boolean }) {
  const label = useLanguage().testi.telefono.updatePage
  const [visible, setVisible] = useState(false)
  const busyRef = useLatest(busy)

  useEffect(() => {
    // Only in the browser: there window.lume already exists, and it is the bridge to the computer.
    if (window.lume?.kind !== 'remote') return
    let stopped = false
    let running = false
    let renewed = false

    /** Compares the page with the computer's one; skipped if already running or hidden. */
    async function check() {
      if (stopped || running || document.visibilityState === 'hidden') return
      const local = pageSignature()
      if (!local) return
      running = true
      try {
        if ('serviceWorker' in navigator) {
          const registration = await navigator.serviceWorker.getRegistration()
          await registration?.update()
        }
        const remote = await remoteSignature(fetch)
        if (stopped || !remote) return
        if (remote === local) {
          // Same files, but the page may have changed: renew the copy, so it does not expire.
          if (!renewed) renewed = await refresh()
          return
        }
        const tried = sessionStorage.getItem('lume-pagina')
        if (tried === remote || busyRef.current) {
          setVisible(true)
          return
        }
        await reload(remote)
      } catch {
        /* the computer may be off: the page stays as it is */
      } finally {
        running = false
      }
    }

    void check()
    const interval = window.setInterval(() => void check(), 60_000)
    document.addEventListener('visibilitychange', check)
    window.addEventListener('pageshow', check)
    window.addEventListener('focus', check)
    return () => {
      stopped = true
      window.clearInterval(interval)
      document.removeEventListener('visibilitychange', check)
      window.removeEventListener('pageshow', check)
      window.removeEventListener('focus', check)
    }
  }, [busyRef])

  if (!visible) return null

  return (
    <div
      className="fixed inset-x-0 z-60 flex justify-center px-3"
      style={{ top: 'calc(env(safe-area-inset-top) + 4.25rem)' }}
    >
      <button
        type="button"
        data-above-sheets
        onClick={() => void reload()}
        className="btn btn-solid btn-lg pointer-events-auto shadow-lg"
      >
        {label}
      </button>
    </div>
  )
}

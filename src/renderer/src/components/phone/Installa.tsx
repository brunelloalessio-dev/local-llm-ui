import { useEffect, useState } from 'react'
import { useLanguage } from '../../language'

/** The browser's install event, which TypeScript does not describe. */
type PromptInstallazione = Event & { prompt: () => Promise<void> }

/**
 * Registers the service worker of the web page. Does nothing if window.lume is already there, or outside a secure context.
 */
export function registraPwa(): void {
  if (window.lume) return
  if (!window.isSecureContext || !('serviceWorker' in navigator)) return
  window.addEventListener('load', () => {
    void navigator.serviceWorker.register('/sw.js').then((registro) => registro.update())
  })
}

/**
 * The button that installs the web page as an app, where the browser offers it.
 *
 * @param props.className look of the button, chosen by whoever places it
 * @returns the button, or nothing if there is no offer or it is already installed
 */
export function Installa({ className }: { className?: string }) {
  const [evento, setEvento] = useState<PromptInstallazione | null>(null)
  const { testi } = useLanguage()

  useEffect(() => {
    /** Holds the browser's own offer back, to show it from our button. @param event beforeinstallprompt */
    const prendi = (event: Event) => {
      event.preventDefault()
      setEvento(event as PromptInstallazione)
    }
    window.addEventListener('beforeinstallprompt', prendi)
    return () => window.removeEventListener('beforeinstallprompt', prendi)
  }, [])

  if (!evento || window.matchMedia('(display-mode: standalone)').matches) return null

  return (
    <button
      type="button"
      className={className}
      onClick={() => {
        void evento.prompt()
        setEvento(null)
      }}
    >
      {testi.barra.installa}
    </button>
  )
}

import { useEffect, useState } from 'react'
import { useLanguage } from '../../language'

/** The browser's install event, which TypeScript does not describe. */
type InstallPromptEvent = Event & { prompt: () => Promise<void> }

/**
 * Registers the service worker of the web page. Does nothing if window.lume is already there, or outside a secure context.
 */
export function registerPwa(): void {
  if (window.lume) return
  if (!window.isSecureContext || !('serviceWorker' in navigator)) return
  window.addEventListener('load', () => {
    void navigator.serviceWorker.register('/sw.js').then((registration) => registration.update())
  })
}

/**
 * The button that installs the web page as an app, where the browser offers it.
 *
 * @param props.className look of the button, chosen by whoever places it
 * @returns the button, or nothing if there is no offer or it is already installed
 */
export function InstallButton({ className }: { className?: string }) {
  const [offer, setOffer] = useState<InstallPromptEvent | null>(null)
  const { testi: labels } = useLanguage()

  useEffect(() => {
    /** Holds the browser's own offer back, to show it from our button. @param event beforeinstallprompt */
    const capture = (event: Event) => {
      event.preventDefault()
      setOffer(event as InstallPromptEvent)
    }
    window.addEventListener('beforeinstallprompt', capture)
    return () => window.removeEventListener('beforeinstallprompt', capture)
  }, [])

  if (!offer || window.matchMedia('(display-mode: standalone)').matches) return null

  return (
    <button
      type="button"
      className={className}
      onClick={() => {
        void offer.prompt()
        setOffer(null)
      }}
    >
      {labels.barra.installa}
    </button>
  )
}

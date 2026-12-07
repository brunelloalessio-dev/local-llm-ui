import { useEffect, useState } from 'react'

type PromptInstallazione = Event & { prompt: () => Promise<void> }

export function registraPwa(): void {
  if (window.lume) return
  if (!window.isSecureContext || !('serviceWorker' in navigator)) return
  window.addEventListener('load', () => {
    void navigator.serviceWorker.register('/sw.js').then((registro) => registro.update())
  })
}

export function Installa({ className }: { className?: string }) {
  const [evento, setEvento] = useState<PromptInstallazione | null>(null)

  useEffect(() => {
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
      Installa l’app
    </button>
  )
}

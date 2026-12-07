import type { Settings } from './types'

const QUI = /^(localhost|127\.\d+\.\d+\.\d+|0\.0\.0\.0|\[::1\])$/

/** Il nome del server a cui vanno le domande, oppure null se il modello gira sul Mac. */
export function servizioEsterno(settings: Pick<Settings, 'provider' | 'ollamaUrl' | 'openaiBaseUrl'>): string | null {
  const indirizzo = settings.provider === 'openai' ? settings.openaiBaseUrl : settings.ollamaUrl
  if (!indirizzo?.trim()) return null
  try {
    const url = new URL(/^https?:\/\//i.test(indirizzo) ? indirizzo : `http://${indirizzo}`)
    return QUI.test(url.hostname) ? null : url.hostname
  } catch {
    return null
  }
}

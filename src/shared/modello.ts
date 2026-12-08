import { installato } from './modelli'
import type { Settings } from './types'

const QUI = /^(localhost|127\.\d+\.\d+\.\d+|0\.0\.0\.0|\[::1\])$/

/**
 * Un modello di Ollama Cloud risponde dai server di Ollama anche se Ollama è su questo computer.
 * Si riconosce dal nome, oppure perché Ollama lo segna come remoto (`remoti`, da `OllamaStatus`).
 */
export function modelloCloud(modello: string, remoti: string[] = []): boolean {
  return /[-:]cloud$/i.test(modello.trim()) || installato(remoti, modello)
}

/** Il nome del server, se l'indirizzo non è questo computer. */
function serverAltrove(settings: Pick<Settings, 'provider' | 'ollamaUrl' | 'openaiBaseUrl'>): string | null {
  const indirizzo = settings.provider === 'openai' ? settings.openaiBaseUrl : settings.ollamaUrl
  if (!indirizzo?.trim()) return null
  try {
    const url = new URL(/^https?:\/\//i.test(indirizzo) ? indirizzo : `http://${indirizzo}`)
    return QUI.test(url.hostname) ? null : url.hostname
  } catch {
    return null
  }
}

/**
 * Quello che gli altri dispositivi sanno dei server: niente, se il modello sta su questo computer;
 * se sta altrove il solo nome, perché devono poter dire dove vanno le domande. Restano gli stessi
 * due campi, così lo dice giusto anche una pagina più vecchia del computer.
 */
export function indirizziPerGliAltri(
  settings: Pick<Settings, 'provider' | 'ollamaUrl' | 'openaiBaseUrl'>
): Pick<Settings, 'ollamaUrl' | 'openaiBaseUrl'> {
  const nome = serverAltrove(settings)
  const indirizzo = nome ? `http://${nome}` : ''
  return settings.provider === 'openai'
    ? { ollamaUrl: '', openaiBaseUrl: indirizzo }
    : { ollamaUrl: indirizzo, openaiBaseUrl: '' }
}

/**
 * Dove vanno le domande quando non restano sul computer che fa da server, oppure null.
 * `modello` è quello della chat: conta quanto l'indirizzo del server.
 */
export function servizioEsterno(
  settings: Pick<Settings, 'provider' | 'ollamaUrl' | 'openaiBaseUrl'>,
  modello: string,
  remoti?: string[]
): string | null {
  return serverAltrove(settings) ?? (modelloCloud(modello, remoti) ? 'Ollama Cloud' : null)
}

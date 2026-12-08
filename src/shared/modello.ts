import { installato } from './modelli'
import type { Settings } from './types'

/** Host names that mean this computer. */
const QUI = /^(localhost|127\.\d+\.\d+\.\d+|0\.0\.0\.0|\[::1\])$/

/**
 * An Ollama Cloud model answers from Ollama's servers even if Ollama runs on this computer.
 * It is recognised by name, or because Ollama marks it as remote.
 *
 * @param modello Model name.
 * @param remoti Remote models, from `OllamaStatus`.
 */
export function modelloCloud(modello: string, remoti: string[] = []): boolean {
  return /[-:]cloud$/i.test(modello.trim()) || installato(remoti, modello)
}

/** The server's host name, if the address is not this computer; otherwise null. */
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
 * What the other devices know about the servers: nothing if the model is on this computer;
 * if it is elsewhere only the host name, because they must be able to say where the
 * questions go. The two fields stay the same, so a page older than the computer says it right too.
 * ! The full address must not leave the computer.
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
 * Where the questions go when they do not stay on the computer acting as server.
 * ! Anything telling the user where data goes must use this, with that chat's model.
 *
 * @param settings Which server is configured.
 * @param modello The chat's model: it counts as much as the server address.
 * @param remoti Remote models, from `OllamaStatus`.
 * @returns The name of the external service, or null.
 * @example servizioEsterno(settings, 'glm-5:cloud') // 'Ollama Cloud' with Ollama on this computer
 */
export function servizioEsterno(
  settings: Pick<Settings, 'provider' | 'ollamaUrl' | 'openaiBaseUrl'>,
  modello: string,
  remoti?: string[]
): string | null {
  return serverAltrove(settings) ?? (modelloCloud(modello, remoti) ? 'Ollama Cloud' : null)
}

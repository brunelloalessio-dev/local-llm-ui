import { isInstalled } from './recommendedModel'
import type { Settings } from './types'

/** Host names that mean this computer. */
const LOCAL_HOST = /^(localhost|127\.\d+\.\d+\.\d+|0\.0\.0\.0|\[::1\])$/

/** Addresses and names that only exist inside a home network. */
const HOME_HOST =
  /^(10(\.\d+){3}|192\.168(\.\d+){2}|172\.(1[6-9]|2\d|3[01])(\.\d+){2}|169\.254(\.\d+){2}|\[(f[cd][0-9a-f]{2}|fe[89ab][0-9a-f]):.*\]|.+\.(local|home\.arpa)\.?)$/i

/**
 * Tells whether the name `externalService` returned is a computer of the home network.
 * When in doubt it says no, and the screen keeps saying the chat goes online.
 *
 * @example isHomeAddress('192.168.1.20') // true
 */
export function isHomeAddress(service: string): boolean {
  return HOME_HOST.test(service)
}

/**
 * An Ollama Cloud model answers from Ollama's servers even if Ollama runs on this computer.
 * It is recognised by name, or because Ollama marks it as remote.
 *
 * @param model Model name.
 * @param remoteModels Remote models, from `OllamaStatus`.
 */
export function isCloudModel(model: string, remoteModels: string[] = []): boolean {
  return /[-:]cloud$/i.test(model.trim()) || isInstalled(remoteModels, model)
}

/** The server's host name, if the address is not this computer; otherwise null. */
function serverElsewhere(settings: Pick<Settings, 'provider' | 'ollamaUrl' | 'openaiBaseUrl'>): string | null {
  const address = settings.provider === 'openai' ? settings.openaiBaseUrl : settings.ollamaUrl
  if (!address?.trim()) return null
  try {
    const url = new URL(/^https?:\/\//i.test(address) ? address : `http://${address}`)
    return LOCAL_HOST.test(url.hostname) ? null : url.hostname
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
export function addressesForOthers(
  settings: Pick<Settings, 'provider' | 'ollamaUrl' | 'openaiBaseUrl'>
): Pick<Settings, 'ollamaUrl' | 'openaiBaseUrl'> {
  const hostname = serverElsewhere(settings)
  const address = hostname ? `http://${hostname}` : ''
  return settings.provider === 'openai'
    ? { ollamaUrl: '', openaiBaseUrl: address }
    : { ollamaUrl: address, openaiBaseUrl: '' }
}

/**
 * Where the questions go when they do not stay on the computer acting as server:
 * `isHomeAddress` tells a computer at home from the internet.
 * ! Anything telling the user where data goes must use this, with that chat's model.
 *
 * @param settings Which server is configured.
 * @param model The chat's model: it counts as much as the server address.
 * @param remoteModels Remote models, from `OllamaStatus`.
 * @returns The name of the external service, or null.
 * @example externalService(settings, 'glm-5:cloud') // 'Ollama Cloud' with Ollama on this computer
 */
export function externalService(
  settings: Pick<Settings, 'provider' | 'ollamaUrl' | 'openaiBaseUrl'>,
  model: string,
  remoteModels?: string[]
): string | null {
  const server = serverElsewhere(settings)
  const cloud = isCloudModel(model, remoteModels) ? 'Ollama Cloud' : null
  // A computer at home with a cloud model sends the questions online all the same.
  if (server && !isHomeAddress(server)) return server
  return cloud ?? server
}

import type { OllamaStatus } from './types'

/**
 * The line above the message box when the model server does not answer.
 *
 * @param status The reason given, and whether the server is Ollama (`gestisceMemoria`
 * is false for an OpenAI-style server).
 * @returns The warning in Italian, with what to do.
 */
export function offlineNotice({ error, gestisceMemoria }: Pick<OllamaStatus, 'error' | 'gestisceMemoria'>): string {
  // The reason already ends with a period: keeping it would show two.
  const clean = error?.replace(/\.$/, '') ?? ''
  // Some reasons already start like this: repeating it would look like a Fioca bug.
  if (gestisceMemoria !== false && clean.startsWith('Ollama non è attivo')) {
    return `${clean}. Avvialo e controlla l'URL nelle impostazioni.`
  }
  const reason = clean ? `: ${clean}` : ''
  return gestisceMemoria === false
    ? `Il server non risponde${reason}. Controlla l'URL nelle impostazioni.`
    : `Ollama non è attivo${reason}. Avvialo e controlla l'URL nelle impostazioni.`
}

import type { OllamaStatus } from './types'

/**
 * The line above the message box when the model server does not answer.
 *
 * @param status The reason given, and whether the server is Ollama (`gestisceMemoria`
 * is false for an OpenAI-style server).
 * @returns The warning in Italian, with what to do.
 */
export function avvisoSpento({ error, gestisceMemoria }: Pick<OllamaStatus, 'error' | 'gestisceMemoria'>): string {
  // The reason already ends with a period: keeping it would show two.
  const pulito = error?.replace(/\.$/, '') ?? ''
  // Some reasons already start like this: repeating it would look like a Fioca bug.
  if (gestisceMemoria !== false && pulito.startsWith('Ollama non è attivo')) {
    return `${pulito}. Avvialo e controlla l'URL nelle impostazioni.`
  }
  const motivo = pulito ? `: ${pulito}` : ''
  return gestisceMemoria === false
    ? `Il server non risponde${motivo}. Controlla l'URL nelle impostazioni.`
    : `Ollama non è attivo${motivo}. Avvialo e controlla l'URL nelle impostazioni.`
}

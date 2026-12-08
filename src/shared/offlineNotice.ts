import { LINGUE, TESTI, type Testi } from './lingue/index'
import type { OllamaStatus } from './types'

/**
 * The line above the message box when the model server does not answer.
 *
 * @param status The reason given, and whether the server is Ollama (`gestisceMemoria`
 * is false for an OpenAI-style server).
 * @param texts Words in the interface language.
 * @returns The warning, with what to do.
 */
export function offlineNotice(
  { error, gestisceMemoria }: Pick<OllamaStatus, 'error' | 'gestisceMemoria'>,
  texts: Testi['chat']
): string {
  // The reason already ends with a period: keeping it would show two.
  const clean = error?.replace(/\.$/, '') ?? ''
  // Some reasons already start like this: repeating it would look like a Fioca bug.
  // ! The computer writes in its own language, which may not be the one of this screen.
  if (gestisceMemoria !== false && LINGUE.some((language) => clean.startsWith(TESTI[language].errors.ollamaDown))) {
    return `${texts.ollamaOffReason(clean)}. ${texts.startAndCheck}`
  }
  const reason = clean ? `: ${clean}` : ''
  return gestisceMemoria === false ? texts.serverOff(reason) : texts.ollamaOff(reason)
}

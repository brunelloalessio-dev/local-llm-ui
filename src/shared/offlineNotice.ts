import { LINGUE, TESTI, type Testi } from './lingue/index'
import type { OllamaStatus } from './types'

/**
 * The line above the message box when the model server does not answer.
 *
 * @param status The reason given, and whether the server is Ollama (`gestisceMemoria`
 * is false for an OpenAI-style server).
 * @param texts Words in the interface language.
 * @param remote True on a phone or another computer: the address of the model can only be changed on
 * the home computer, so the line says to go there and leaves the technical reason out.
 * @returns The warning, with what to do.
 */
export function offlineNotice(
  { error, gestisceMemoria }: Pick<OllamaStatus, 'error' | 'gestisceMemoria'>,
  texts: Testi['chat'],
  remote = false
): string {
  if (remote) return gestisceMemoria === false ? texts.serverOffRemote : texts.ollamaOffRemote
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

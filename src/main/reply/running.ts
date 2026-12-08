import type { ChatEvent, InCorso } from '../../shared/types'

export type Emit = (event: ChatEvent) => void

/** La risposta in scrittura. Dopo, mentre si preparano i suggerimenti, è già null. */
export let scrivendo: (InCorso & { controller: AbortController }) | null = null

export function rispostaInCorso(): InCorso | null {
  if (!scrivendo || scrivendo.controller.signal.aborted) return null
  return { conversationId: scrivendo.conversationId, messageId: scrivendo.messageId }
}

export function staScrivendo(): boolean {
  return rispostaInCorso() !== null
}

export function finita(controller: AbortController): void {
  if (scrivendo?.controller === controller) scrivendo = null
}

export function setScrivendo(next: typeof scrivendo): void {
  scrivendo = next
}

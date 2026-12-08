import type { Conversation, OllamaMessage } from './types'

/** Rough ratio used to estimate tokens without a tokenizer. */
const CARATTERI_PER_TOKEN = 3.5
/** System instructions and search tools, while the model has not counted yet. */
const DI_BASE = 900
/** Above this share it is worth compacting. */
export const QUASI_PIENO = 0.7
/** With an external service the limit is unknown: warn only for huge chats. */
const ENORME_ESTERNA = 100_000

/**
 * The text of a turn as sent to the model.
 * ! The time goes at the end of the single message: in the system instructions it would
 * ! force the model to reread everything.
 */
export function testoDelTurno(message: OllamaMessage): string {
  return message.ora ? `${message.content}\n\n[ora: ${message.ora}]` : (message.content ?? '')
}

/** Total characters of the contents in a transcript. */
export function caratteri(transcript: OllamaMessage[]): number {
  return transcript.reduce((totale, message) => totale + (message.content?.length ?? 0), 0)
}

/** Estimated tokens for a number of characters. */
export function tokenDa(numeroCaratteri: number): number {
  return Math.round(numeroCaratteri / CARATTERI_PER_TOKEN)
}

/**
 * How much context the chat takes.
 *
 * @param conversation The chat; the count from the model is used when there is one.
 * @param numCtx Context size of the local model.
 * @param esterno The model is on an external service.
 * @returns `quota` from 0 to 1, or null if the limit is unknown, and whether it is nearly full.
 */
export function contestoDi(
  conversation: Conversation,
  numCtx: number,
  esterno: boolean
): { quota: number | null; quasiPieno: boolean } {
  if (esterno) return { quota: null, quasiPieno: caratteri(conversation.transcript) > ENORME_ESTERNA }
  const token = conversation.contestoToken ?? DI_BASE + tokenDa(caratteri(conversation.transcript))
  const quota = Math.min(1, token / Math.max(1, numCtx))
  return { quota, quasiPieno: quota >= QUASI_PIENO }
}

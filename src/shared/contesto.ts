import type { Conversation, OllamaMessage } from './types'

const CARATTERI_PER_TOKEN = 3.5
/** Istruzioni di sistema e strumenti di ricerca, quando il modello non ha ancora contato. */
const DI_BASE = 900
/** Oltre questa quota conviene compattare. */
export const QUASI_PIENO = 0.7
/** Con un servizio esterno il limite non si sa: si avvisa solo per chat enormi. */
const ENORME_ESTERNA = 100_000

/** L'ora sta in coda al singolo messaggio: nelle istruzioni costringerebbe a rileggere tutto. */
export function testoDelTurno(message: OllamaMessage): string {
  return message.ora ? `${message.content}\n\n[ora: ${message.ora}]` : (message.content ?? '')
}

export function caratteri(transcript: OllamaMessage[]): number {
  return transcript.reduce((totale, message) => totale + (message.content?.length ?? 0), 0)
}

export function tokenDa(numeroCaratteri: number): number {
  return Math.round(numeroCaratteri / CARATTERI_PER_TOKEN)
}

/** Quanto contesto occupa la chat. `quota` è null se il limite non si conosce. */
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

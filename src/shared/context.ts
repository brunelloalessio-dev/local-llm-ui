import type { Conversation, OllamaMessage } from './types'

/** Rough ratio used to estimate tokens without a tokenizer. */
const CHARS_PER_TOKEN = 3.5
/**
 * System instructions and tools, while the model has not counted yet. Measured with gemma4 on 17/12/2026
 * (`piano/archivio/prompt-modello.md` §0, trial of the tool list): 7,286 tokens, not the 900 once guessed.
 */
const BASE_TOKENS = 7300
/** Above this share it is worth compacting. */
const ALMOST_FULL = 0.7
/** With an external service the limit is unknown: warn only for huge chats. */
const HUGE_EXTERNAL_CHARS = 100_000

/**
 * The text of a turn as sent to the model.
 * ! The time goes at the end of the single message: in the system instructions it would
 * ! force the model to reread everything.
 */
export function turnText(message: OllamaMessage): string {
  return message.ora ? `${message.content}\n\n[ora: ${message.ora}]` : (message.content ?? '')
}

/** Total characters of the contents in a transcript. */
export function charCount(transcript: OllamaMessage[]): number {
  return transcript.reduce((total, message) => total + (message.content?.length ?? 0), 0)
}

/** Estimated tokens for a number of characters. */
export function tokensFrom(chars: number): number {
  return Math.round(chars / CHARS_PER_TOKEN)
}

/**
 * Where the context of a chat goes, for the sheet under the percentage.
 *
 * @param conversation The chat; the count from the model is used when there is one.
 * @param numCtx Context size of the local model.
 * @returns tokens used, the part taken by instructions and tools (estimated), the rest which is the
 *   chat, the free room and the percentage at which Fioca offers to compact.
 */
export function contextParts(conversation: Conversation, numCtx: number) {
  const total = conversation.contestoToken ?? BASE_TOKENS + tokensFrom(charCount(conversation.transcript))
  const base = Math.min(BASE_TOKENS, total)
  return {
    base,
    chat: total - base,
    free: Math.max(0, numCtx - total),
    compactAt: Math.round(ALMOST_FULL * 100)
  }
}

/**
 * How much context the chat takes.
 *
 * @param conversation The chat; the count from the model is used when there is one.
 * @param numCtx Context size of the local model.
 * @param external The model is on an external service.
 * @returns `quota` from 0 to 1, or null if the limit is unknown, and whether it is nearly full.
 */
export function contextOf(
  conversation: Conversation,
  numCtx: number,
  external: boolean
): { quota: number | null; quasiPieno: boolean } {
  if (external) return { quota: null, quasiPieno: charCount(conversation.transcript) > HUGE_EXTERNAL_CHARS }
  const token = conversation.contestoToken ?? BASE_TOKENS + tokensFrom(charCount(conversation.transcript))
  const share = Math.min(1, token / Math.max(1, numCtx))
  return { quota: share, quasiPieno: share >= ALMOST_FULL }
}

// An answer kept as an earlier version: by «Rifai», by a version chosen again, by a passage redone.
import type { ReplyVersion, UiMessage } from '../../shared/types'

/**
 * The answer as it is now, in the shape of an earlier version.
 *
 * @param message - the answer
 * @returns what a version keeps of it
 */
export function versionOf(message: UiMessage): ReplyVersion {
  return {
    content: message.content,
    thinking: message.thinking,
    traces: message.traces,
    plan: message.plan,
    ragionato: message.ragionato,
    error: message.error,
    modello: message.modello,
    // Only on a translation: an answer that is not one keeps the shape it always had on disk.
    ...(message.translatedTo ? { translatedTo: message.translatedTo } : {}),
    ...(message.unwritten ? { unwritten: true } : {}),
    ...(message.unchecked ? { unchecked: message.unchecked } : {})
  }
}

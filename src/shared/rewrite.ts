import { REWRITE_PREVIOUS_MAX } from './limits'
import type { Rewrite } from './types'
import { cutText, isObject } from './validate'

/** The kinds of rewriting offered under an answer. */
const REWRITE_KINDS = ['shorter', 'longer', 'simpler', 'translate'] as const

/** The languages the answer can be translated into, written the way their speakers write them. */
export const TRANSLATE_TARGETS = ['Italiano', 'English', 'Español', 'Français', 'Deutsch'] as const

/**
 * Checks a rewriting request that came from outside.
 *
 * @param value - anything
 * @returns the request, or undefined if it is not one: a translation needs one of the known languages
 */
export function receivedRewrite(value: unknown): Rewrite | undefined {
  if (!isObject(value)) return undefined
  const kind = REWRITE_KINDS.find((known) => known === value.kind)
  const previous = cutText(value.previous, REWRITE_PREVIOUS_MAX).trim()
  if (!kind || !previous) return undefined
  if (kind !== 'translate') return { kind, previous }
  // ! Only the listed names: the text goes into the model's message, so nothing else may in.
  const language = TRANSLATE_TARGETS.find((known) => known === value.language)
  return language ? { kind, language, previous } : undefined
}

/**
 * The line added at the end of the user's message, for the model only: the answer given so far
 * and what to do with it. The chat shows nothing of it.
 * ! It goes at the end of the message, never in the system prompt: that would make the model
 * ! reread the whole chat.
 *
 * @param rewrite - what was asked
 * @returns the text to append, starting with a blank line
 * @example rewriteNote({ kind: 'shorter', previous: '…' }) // '\n\n[Hai già risposto così: …'
 */
export function rewriteNote(rewrite: Rewrite): string {
  const what = {
    shorter: 'in modo più breve, tenendo solo l’essenziale, nella stessa lingua',
    longer: 'con più dettagli ed esempi, restando chiara, nella stessa lingua',
    simpler: 'con parole più semplici e frasi corte, nella stessa lingua',
    translate: `traducendola in ${rewrite.language ?? ''}, senza aggiungere altro`
  }[rewrite.kind]
  return (
    `\n\n[Hai già risposto così:\n${rewrite.previous}\n\n` +
    `Riscrivi quella risposta ${what}. Rispondi solo con il testo nuovo: niente ricerche in rete, ` +
    'niente commenti sul fatto che l’hai riscritta.]'
  )
}

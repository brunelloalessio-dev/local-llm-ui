// A coding answer that talks about a file change without one in this turn's log.
import { claimsFileChange, stepsSince, turnWroteFiles } from '../../shared/codingClaim'
import type { Live } from './live'

/**
 * Sets or clears the note under a coding answer. Only the steps added during this reply count:
 * a file written in an earlier turn does not excuse a claim made now. The step id from the start
 * of the reply is the mark, because the log drops its oldest entries once it is full. An ordinary
 * chat is left alone.
 *
 * @param live - the reply, with the text already as it will be shown
 * @returns nothing
 */
export function markUnwrittenClaim(live: Live): void {
  if (!live.coding) return
  const steps = stepsSince(live.conversation.codingLog ?? [], live.logAnchor)
  if (turnWroteFiles(steps) || !claimsFileChange(live.draft.content)) delete live.draft.unwritten
  else live.draft.unwritten = true
}

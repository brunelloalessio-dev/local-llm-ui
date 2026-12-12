import { NOTES_NUDGE, needsNotesNudge } from '../../shared/automationNotes'
import { LIMITS, type Conversation, type Settings } from '../../shared/types'
import type { StreamResult } from '../ollama'
import { notesToolsFor } from './notesCall'

/** The parts of a reply this check looks at. */
type NotesLive = {
  conversation: Conversation
  roundStart: number
  settings: Settings | null
  draft: { content: string }
}

/**
 * An automation that answers without ever calling its notes tool is sent back once: the answer
 * is kept for the model, taken off the screen, and the model is asked to write the notes first.
 * Only for automations, where nobody reads the answer while it is written, and only with reasoning
 * off: with it on the models call the tool by themselves. A run whose notes did not change pays for
 * the answer twice; that is the price of not trusting a model that says «done» without calling.
 *
 * @param live - the reply
 * @param result - the round that wrote the answer
 * @param round - the round number, starting at 1
 * @returns true when the model was sent back, so the loop goes on
 */
export function writeNotesFirst(live: NotesLive, result: StreamResult, round: number): boolean {
  const { conversation } = live
  // ! Never on the last rounds: the model would have no room to write the answer again.
  if (live.settings?.think || round >= LIMITS.maxRounds - 1) return false
  if (!conversation.automatic || !notesToolsFor(conversation).length) return false
  if (!needsNotesNudge(conversation.transcript)) return false
  // ! The model writes the answer again after the notes: the first copy must not stay on screen.
  live.draft.content = live.draft.content.slice(0, live.roundStart)
  conversation.transcript.push(
    { role: 'assistant', content: result.content, thinking: result.thinking || undefined },
    { role: 'user', hidden: true, content: NOTES_NUDGE }
  )
  return true
}

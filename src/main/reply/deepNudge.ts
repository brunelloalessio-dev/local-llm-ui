import { LIMITS, type Conversation, type Settings, type ToolTrace } from '../../shared/types'
import {
  DEEP_MIN_PAGES,
  DEEP_MIN_SEARCHES,
  needsMoreSearch,
  unreadPages,
  type SearchEffort
} from '../../shared/deepSearch'
import type { StreamResult } from '../ollama'
import { deepNudgeFor } from '../prompts'
import { computerTexts } from '../language'
import type { Emit } from './running'

/** The parts of a reply this check looks at. */
type DeepLive = {
  emit: Emit
  conversation: Conversation
  web: boolean
  pythonBroken: boolean
  settings: Settings | null
  effort: SearchEffort
  draft: { traces?: ToolTrace[] }
}

/**
 * With a deep search, an answer written after too little searching is kept as it is and the
 * model is asked to search and read more before the final one.
 *
 * @param live - the reply
 * @param result - the round that wrote the answer
 * @param round - the round number, starting at 1
 * @returns true when the model was sent back, so the loop goes on
 */
export function searchAgain(live: DeepLive, result: StreamResult, round: number): boolean {
  const deep = live.web && live.settings?.deepSearch && !live.pythonBroken
  if (!deep || !needsMoreSearch(live.effort, round, LIMITS.maxRounds)) return false
  live.effort.nudges += 1
  live.conversation.transcript.push(
    { role: 'assistant', content: result.content, thinking: result.thinking || undefined },
    { role: 'user', hidden: true, content: deepNudgeFor(pagesToRead(live)) }
  )
  live.emit({ type: 'activity', conversationId: live.conversation.id, text: computerTexts().activity.askingAgain })
  return true
}

/**
 * The pages to name in the follow-up: only once the searches are enough, so the model
 * reads what it found instead of searching again.
 *
 * @param live - the reply
 * @returns the addresses to open, empty when another search is what is missing
 */
function pagesToRead(live: DeepLive): string[] {
  const { searches, pages } = live.effort
  if (searches < DEEP_MIN_SEARCHES || pages >= DEEP_MIN_PAGES) return []
  return unreadPages(live.draft.traces || [], DEEP_MIN_PAGES - pages)
}

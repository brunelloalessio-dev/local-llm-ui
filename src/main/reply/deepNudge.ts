import { LIMITS, type Conversation, type Settings } from '../../shared/types'
import { needsMoreSearch, type SearchEffort } from '../../shared/deepSearch'
import type { StreamResult } from '../ollama'
import { DEEP_NUDGE } from '../prompts'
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
    { role: 'user', hidden: true, content: DEEP_NUDGE }
  )
  live.emit({ type: 'activity', conversationId: live.conversation.id, text: computerTexts().activity.askingAgain })
  return true
}

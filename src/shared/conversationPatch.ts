import type { ChatTag } from './chatTag'
import type { Mode } from './types'

/** What `patchConversation` may change in one chat. Each field is optional: only the ones given change. */
export type ConversationPatch = {
  mode?: Mode
  model?: string
  webSearch?: boolean
  quadernoId?: string
  tag?: ChatTag | 'none'
  /** Plan mode of a coding chat. */
  codingPlan?: boolean
  /** The automatic commit of a coding chat: only the computer's window can set it. */
  codingCommit?: boolean
}

import type { UiMessage } from '../../../../shared/types'
import { Answer } from './Answer'
import { UserBubble } from './UserBubble'

/**
 * One message of the chat: the bubble of the user, or the answer with its work, sources,
 * versions, follow-up questions, notes to keep and buttons.
 *
 * @param props.message the message
 * @param props.canEdit whether the user message can be edited
 * @param props.canRetry whether the answer can be redone; it also unlocks versions, follow-ups,
 *   notes and reading aloud
 * @returns the user bubble or the answer
 */
export function Message({ message, canEdit, canRetry }: { message: UiMessage; canEdit: boolean; canRetry: boolean }) {
  if (message.role === 'user') return <UserBubble message={message} canEdit={canEdit} />
  return <Answer message={message} canRetry={canRetry} />
}

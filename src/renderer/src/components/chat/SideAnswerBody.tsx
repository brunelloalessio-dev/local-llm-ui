import type { UiMessage } from '../../../../shared/types'
import { AnswerText } from './AnswerText'
import { AnswerViewContext } from './answerView'
import { ErrorCard } from './ErrorCard'
import { Sources } from './Sources'
import { ToolAskCard } from './ToolAskCard'
import { useAnswerView } from './useAnswerView'
import { WorkLog } from './WorkLog'

/**
 * The pieces of an answer that a side chat can have: what the model did (searches, pages, reasoning), the
 * text, the sources, the error, and the card that asks before reading the Calendar, a document or a
 * program. Cards that leave something behind are not offered in a temporary chat, and it cannot be redone.
 *
 * @param props.message the answer in the side chat
 * @returns the answer
 */
export function SideAnswerBody({ message }: { message: UiMessage }) {
  const view = useAnswerView(message, false)
  const { shown, streaming } = view
  return (
    <AnswerViewContext.Provider value={view}>
      <article className="text-sm leading-6">
        <WorkLog shown={shown} running={streaming} />
        {shown.content && <AnswerText messageId={message.id} text={shown.content} streaming={streaming} />}
        {/* Sources show once the answer is over: before that they would move at every line. */}
        {!streaming && <Sources message={shown} />}
        <ErrorCard />
        {streaming && <ToolAskCard message={message} />}
      </article>
    </AnswerViewContext.Provider>
  )
}

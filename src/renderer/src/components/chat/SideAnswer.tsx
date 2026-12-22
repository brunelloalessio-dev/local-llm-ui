import { cardWaiting } from '../../../../shared/sideChat'
import type { UiMessage } from '../../../../shared/types'
import { useReadyFrame } from '../../app/appFrame'
import { useLanguage } from '../../language'
import { SideAnswerBody } from './SideAnswerBody'

/**
 * One answer in the panel. Under an answer with a card there is a button that opens its chat in the middle,
 * where the buttons of the card work.
 *
 * @param props.message the answer
 * @returns the answer
 */
export function SideAnswer({ message }: { message: UiMessage }) {
  const { side, sidebar } = useReadyFrame()
  const words = useLanguage().testi.chat.besidePanel
  const { chat, kind } = side
  const card = kind === 'beside' && message.id !== side.streamingMessageId && cardWaiting(message)
  return (
    <div>
      <SideAnswerBody message={message} />
      {card && chat && (
        <button type="button" onClick={() => sidebar.rows.onSelect(chat.id)} className="btn btn-outline mt-2">
          {words.card}
        </button>
      )}
    </div>
  )
}

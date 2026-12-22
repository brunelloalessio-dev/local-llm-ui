import { useReadyFrame } from '../../app/appFrame'
import { BesideHead } from './BesideHead'
import { SideHead } from './SideHead'
import { SideMessages } from './SideMessages'
import { SideOpenChat } from './SideOpenChat'
import { SideQuestionBox } from './SideQuestionBox'

/**
 * What the panel beside the chat shows, or the sheet of «Ask on the side» on a narrow screen: the top row,
 * the messages and a message box of its own. No props: it reads the chat of the panel from the app.
 *
 * @returns the content, or nothing when there is no chat for it
 */
export function SideChatBody() {
  const { side } = useReadyFrame()
  if (!side.chat) return null
  return (
    // Its own scroll and place for each chat: another one in the panel starts from its last message.
    <SideOpenChat key={side.chat.id}>
      {side.kind === 'beside' ? <BesideHead /> : <SideHead />}
      <SideMessages />
      <SideQuestionBox />
    </SideOpenChat>
  )
}

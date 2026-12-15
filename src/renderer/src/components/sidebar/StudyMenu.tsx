import { GraduationCap } from 'lucide-react'
import * as DropdownMenu from '@radix-ui/react-dropdown-menu'
import type { Conversation } from '../../../../shared/types'
import { useLanguage } from '../../language'
import { openStudy } from '../chat/studySession'
import { MENU_ITEM } from './menuStyles'
import { useRowCommands } from './sidebarState'

/**
 * The study lines of a chat's menu, when one of its answers has cards. «Study cards» opens the
 * last deck. «Review the missed ones» opens only those, when some were marked.
 *
 * @param props.conversation the chat
 * @returns the lines, or nothing when the chat has no cards
 */
export function StudyMenu({ conversation }: { conversation: Conversation }) {
  const texts = useLanguage().testi.study
  const { onSelect } = useRowCommands()
  const message = [...conversation.messages].reverse().find((item) => item.studyCards?.length)
  const missed = message?.studyMissed?.length ?? 0
  if (!message) return null
  const messageId = message.id

  /** Opens the chat on its cards. */
  function show(missedOnly: boolean) {
    openStudy(messageId, missedOnly)
    onSelect(conversation.id)
  }

  return (
    <>
      <DropdownMenu.Item className={MENU_ITEM} onSelect={() => show(false)}>
        <GraduationCap size={14} />
        {texts.title}
      </DropdownMenu.Item>
      {missed > 0 && (
        <DropdownMenu.Item className={MENU_ITEM} onSelect={() => show(true)}>
          <GraduationCap size={14} />
          {texts.reviewMenu}
        </DropdownMenu.Item>
      )}
    </>
  )
}

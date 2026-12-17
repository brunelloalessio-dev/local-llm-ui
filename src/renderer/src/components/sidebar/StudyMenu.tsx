import { GraduationCap } from 'lucide-react'
import * as DropdownMenu from '@radix-ui/react-dropdown-menu'
import type { Conversation } from '../../../../shared/types'
import { useLanguage } from '../../language'
import { dueCards } from '../../../../shared/studyReview'
import { useNow } from '../common/useNow'
import { openStudy, type StudyScope } from '../chat/studySession'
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
  const now = useNow(60_000)
  const message = [...conversation.messages].reverse().find((item) => item.studyCards?.length)
  const missed = message?.studyMissed?.length ?? 0
  const due = dueCards(message?.studyDue, now).length
  if (!message) return null
  const messageId = message.id

  /** Opens the chat on its cards. */
  function show(scope: StudyScope) {
    openStudy(messageId, scope)
    onSelect(conversation.id)
  }

  return (
    <>
      <DropdownMenu.Item className={MENU_ITEM} onSelect={() => show('all')}>
        <GraduationCap size={14} />
        {texts.title}
      </DropdownMenu.Item>
      {due > 0 && (
        <DropdownMenu.Item className={MENU_ITEM} onSelect={() => show('due')}>
          <GraduationCap size={14} />
          {texts.dueMenu(due)}
        </DropdownMenu.Item>
      )}
      {missed > 0 && (
        <DropdownMenu.Item className={MENU_ITEM} onSelect={() => show('missed')}>
          <GraduationCap size={14} />
          {texts.reviewMenu}
        </DropdownMenu.Item>
      )}
    </>
  )
}

import { useMemo } from 'react'
import { GraduationCap } from 'lucide-react'
import { hasStudyCards, todayCards } from '../../../../shared/studyReview'
import { useLanguage } from '../../language'
import { useNow } from '../common/useNow'
import { HEAD_ENTRY } from '../sidebar/menuStyles'
import { useChatList } from '../sidebar/sidebarState'
import { showStudy } from './studyStore'

/**
 * The sidebar entry of the cards of today, with how many there are. Only for who has study cards in some chat.
 *
 * @returns the button, or nothing without cards
 */
export function StudyButton() {
  const { testi } = useLanguage()
  const now = useNow(60_000)
  const { conversations } = useChatList()
  const [any, count] = useMemo(
    () => [hasStudyCards(conversations), todayCards(conversations, now).length],
    [conversations, now]
  )
  if (!any) return null
  return (
    <button type="button" onClick={() => showStudy(true)} className={HEAD_ENTRY}>
      <GraduationCap size={16} strokeWidth={1.75} />
      <span className="truncate">{testi.study.today}</span>
      {count > 0 && <span className="ml-auto text-xs tabular-nums text-white/70">{count}</span>}
    </button>
  )
}

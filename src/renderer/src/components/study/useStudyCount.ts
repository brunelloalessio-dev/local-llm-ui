import { useMemo } from 'react'
import { hasStudyCards, todayCards } from '../../../../shared/studyReview'
import { useNow } from '../common/useNow'
import { useChatList } from '../sidebar/sidebarState'

/**
 * How many study cards are for today, over all the chats.
 *
 * @returns the number, or null when no chat has study cards
 */
export function useStudyCount(): number | null {
  const now = useNow(60_000)
  const { conversations } = useChatList()
  return useMemo(
    () => (hasStudyCards(conversations) ? todayCards(conversations, now).length : null),
    [conversations, now]
  )
}

import { useEffect, useState } from 'react'
import { todayLines, type TodayLine } from '../../../../shared/today'
import type { WeekItem } from '../../../../shared/week'
import { useOpenChat } from './conversation'

/**
 * Today's lines for the new chat. The Mac's events and reminders are read when the screen appears,
 * only in the computer's window and only with their switches on; the phone gets the automations.
 *
 * @returns the lines, empty when there is nothing to show
 */
export function useToday(): TodayLine[] {
  const { results } = useOpenChat()
  const [items, setItems] = useState<WeekItem[]>([])
  // The day of the screen: read once, like the week.
  const [now] = useState(() => new Date())
  useEffect(() => {
    let live = true
    window.lume.week?.read().then(
      (week) => live && setItems(week.items),
      // A reading that fails leaves the automations alone: the week sheet says why.
      () => undefined
    )
    return () => {
      live = false
    }
  }, [])
  return todayLines(items, results, now)
}

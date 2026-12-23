import { useState } from 'react'
import { dayWords, type ListedDeadline } from '../../../../shared/deadlines'
import { useLanguage } from '../../language'
import { ReminderChoice } from './ReminderChoice'

/**
 * The reminder of a deadline found in a document, still to add. Only in the window.
 *
 * @param props.item the deadline
 * @param props.onClose puts the proposal away
 * @returns the proposal, or what came of it
 */
export function DeadlineReminder({ item, onClose }: { item: ListedDeadline; onClose: () => void }) {
  const words = useLanguage().testi.week.deadlines
  const [now] = useState(() => new Date())
  const title = words.reminder(words.kinds[item.kind], item.what, dayWords(item.day, words.locale, now))
  return (
    <ReminderChoice
      due={{ day: item.day, title }}
      onAdd={(before) => window.lume.deadlines?.remind(item.mark, before).catch(() => null) ?? Promise.resolve(null)}
      onClose={onClose}
    />
  )
}

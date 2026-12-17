import { useState } from 'react'
import { dayLabel, sameDay } from '../../../../shared/messageDay'
import { useLanguage } from '../../language'

/**
 * The line between two days of a chat: «Ieri», «lunedì 14».
 *
 * @param props.at a moment of the day it names
 * @param props.skipToday true on the first message of a chat, which needs no heading when it is from today
 * @returns the heading, or null
 */
export function DayHeading({ at, skipToday }: { at: number; skipToday?: boolean }) {
  const { lingua, testi } = useLanguage()
  // The present is read once: a heading must not change its name while it is on screen.
  const [now] = useState(() => Date.now())
  if (skipToday && sameDay(now, at)) return null
  return (
    <p className="text-center text-xs text-white/70" role="separator">
      {dayLabel(at, now, lingua, testi.chat.dayWords)}
    </p>
  )
}

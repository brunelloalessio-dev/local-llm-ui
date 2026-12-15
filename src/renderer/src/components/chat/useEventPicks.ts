import { useState } from 'react'
import type { Alert, EventOnMessage, Repeat } from '../../../../shared/calendarEvent'

/**
 * What is chosen on an event card before «Add»: until a menu is touched, what the model proposed
 * (and the default calendar).
 *
 * @param card - the proposal on the message
 * @returns the three choices and how to change them
 */
export function useEventPicks(card: EventOnMessage | undefined) {
  const [picked, setRepeat] = useState<Repeat | 'none'>()
  const [warn, setAlert] = useState<Alert | 'none'>()
  const [calendarId, setCalendar] = useState('')
  return {
    repeat: picked ?? card?.proposal.repeat ?? 'none',
    alert: warn ?? card?.proposal.alert ?? 'none',
    calendarId: calendarId || (card?.calendars?.[0]?.id ?? ''),
    setRepeat,
    setAlert,
    setCalendar
  }
}

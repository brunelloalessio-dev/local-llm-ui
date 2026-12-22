import { useState } from 'react'
import { alertsFor, type Alert, type EventOnMessage, type Repeat } from '../../../../shared/calendarEvent'
import { eventPicksText } from '../../../../shared/eventList'
import { momentOf, momentText, movedTo, type Moment } from '../../../../shared/eventMoment'

/**
 * What is chosen on an event card before «Add»: until a menu is touched, what the model proposed
 * (and the default calendar).
 *
 * @param card - the proposal on the message
 * @returns the card as it stands (`shown`, with its day and time), the choices, how to change them, and `events`:
 * the moved event as the request wants it, or undefined while the day and time are the proposed ones
 */
export function useEventPicks(card: EventOnMessage) {
  const [picked, setRepeat] = useState<Repeat | 'none'>()
  const [warn, setAlert] = useState<Alert | 'none'>()
  const [calendarId, setCalendar] = useState('')
  const [moved, setMoment] = useState<Moment>()
  const proposal = moved ? movedTo(card.proposal, moved) : card.proposal
  // What it overlapped was read for the proposed time: elsewhere it says nothing.
  const shown: EventOnMessage = moved ? { ...card, proposal, overlaps: undefined } : card
  const repeat = picked ?? card.proposal.repeat ?? 'none'
  const alert = warn ?? card.proposal.alert ?? 'none'
  return {
    shown,
    proposal,
    moment: moved ?? momentOf(card.proposal),
    events: moved
      ? eventPicksText([{ index: 0, repeat: repeat === 'none' ? null : repeat, when: momentText(proposal) }])
      : undefined,
    repeat,
    // Made all day, an event cannot warn «15 minutes before» any more.
    alert: alert !== 'none' && alertsFor(proposal.allDay).includes(alert) ? alert : ('none' as const),
    calendarId: calendarId || (card.calendars?.[0]?.id ?? ''),
    setRepeat,
    setAlert,
    setCalendar,
    setMoment
  }
}

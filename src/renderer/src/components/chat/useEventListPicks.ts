import { useState } from 'react'
import type { Alert, CardKind, EventOnMessage, EventProposal, Repeat } from '../../../../shared/calendarEvent'
import type { EventPick } from '../../../../shared/eventList'
import { momentOf, momentText, movedTo, type Moment } from '../../../../shared/eventMoment'

/**
 * What is chosen on a card with more than one event before «Add»: which rows are ticked (all, to begin
 * with), the day, time and repetition of each row, the alert and calendar common to all, and which row shows its menu.
 *
 * @param events - the events of the card, in order
 * @returns the choices, how to change them, and the ticked events as the request wants them
 */
export function useEventListPicks(events: EventOnMessage[]) {
  const [unticked, setUnticked] = useState<number[]>([])
  const [repeats, setRepeats] = useState<Record<number, Repeat | 'none'>>({})
  const [moments, setMoments] = useState<Record<number, Moment>>({})
  const [warn, setAlert] = useState<Alert | 'none'>()
  const [calendarId, setCalendar] = useState('')
  const [open, setOpen] = useState<number | null>(null)
  const [chosenKind, setChosenKind] = useState<CardKind>()
  const proposed: CardKind = events[0]?.proposal.reminder ? 'reminder' : 'event'
  const kind = chosenKind ?? proposed
  // The calendars, or lists, of the kind on screen.
  const calendars = kind === proposed ? events[0]?.calendars : events[0]?.other?.calendars
  /** The repetition of a row: what was chosen, or what the model proposed. */
  const repeatOf = (index: number): Repeat | 'none' => repeats[index] ?? events[index]?.proposal.repeat ?? 'none'
  /** The event of a row as it stands: of the kind on screen, at the day and time picked for it. */
  const proposalOf = (index: number): EventProposal => {
    const { reminder: _was, ...rest } = events[index].proposal
    const proposal: EventProposal = kind === 'reminder' ? { ...rest, reminder: true } : rest
    return moments[index] ? movedTo(proposal, moments[index]) : proposal
  }
  const picks: EventPick[] = events.flatMap((event, index) => {
    if (event.state !== 'proposed' || unticked.includes(index)) return []
    const repeat = repeatOf(index)
    const when = moments[index] ? { when: momentText(proposalOf(index)) } : {}
    return [{ index, repeat: repeat === 'none' ? null : repeat, ...when }]
  })
  return {
    picks,
    ticked: (index: number) => !unticked.includes(index),
    toggle: (index: number) =>
      setUnticked((list) => (list.includes(index) ? list.filter((item) => item !== index) : [...list, index])),
    repeatOf,
    /** The day and time of a row, for `EventWhen`. */
    whenOf: (index: number) => ({
      proposal: proposalOf(index),
      moment: moments[index] ?? momentOf(events[index].proposal),
      setMoment: (moment: Moment) => setMoments((all) => ({ ...all, [index]: moment }))
    }),
    moved: (index: number) => moments[index] !== undefined,
    setRepeat: (index: number, value: Repeat | 'none') => setRepeats((all) => ({ ...all, [index]: value })),
    alert: warn ?? events[0]?.proposal.alert ?? 'none',
    setAlert,
    calendarId: calendarId || (calendars?.[0]?.id ?? ''),
    calendars,
    kind,
    /** Switches between Reminders and Calendar: the list picked before is of the other one. */
    setKind: (value: CardKind) => {
      setChosenKind(value)
      setCalendar('')
    },
    setCalendar,
    open,
    setOpen
  }
}

/** What `useEventListPicks` gives, for the rows of the card. */
export type EventListPicks = ReturnType<typeof useEventListPicks>

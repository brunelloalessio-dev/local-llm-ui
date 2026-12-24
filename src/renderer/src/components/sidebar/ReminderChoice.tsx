import { useState } from 'react'
import { dayWords, reminderDay, type RemindOutcome } from '../../../../shared/deadlines'
import { useReadyFrame } from '../../app/appFrame'
import { useLanguage } from '../../language'
import { ChoiceNameContext } from '../common/choiceName'
import { Select } from '../common/Select'

/** How many days before a reminder can come, the usual one first. */
const BEFORE = [7, 30, 14, 3, 1, 0]

/**
 * A reminder still to add: how many days before, and what it will say. Nothing is written until «Add» is pressed.
 *
 * @param props.due the day it is about, `yyyy-MM-dd`, and the words of the reminder
 * @param props.onAdd adds it, that many days before
 * @param props.onClose puts the proposal away
 * @returns the proposal, or what came of it
 */
export function ReminderChoice({
  due,
  onAdd,
  onClose
}: {
  due: { day: string; title: string }
  onAdd: (before: number) => Promise<RemindOutcome | null | undefined>
  onClose: () => void
}) {
  const { week, calendar } = useLanguage().testi
  const words = week.deadlines
  const [now] = useState(() => new Date())
  const possible = BEFORE.filter((days) => reminderDay(due.day, days, now))
  const [before, setBefore] = useState(possible[0] ?? 0)
  const [outcome, setOutcome] = useState<'asking' | 'writing' | 'added' | 'opened' | string>('asking')
  // Of the computer that writes it, not of this device: a phone may be talking to a Windows one.
  const { opensFiles } = useReadyFrame().state

  /** Adds it, and says what went wrong. */
  async function add() {
    setOutcome('writing')
    const done = await onAdd(before)
    setOutcome(done?.ok ? (done.file ? 'opened' : 'added') : (done?.errore ?? words.gone))
  }

  if (outcome === 'added' || outcome === 'opened')
    return (
      <p className="mt-1 text-xs text-emerald-400" role="status">
        {outcome === 'added' ? calendar.event.reminder.added : calendar.event.opened}
      </p>
    )
  const day = reminderDay(due.day, before, now)
  return (
    <div className="mt-2 rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2.5">
      <p className="text-sm">{day && words.preview(due.title, dayWords(day, words.locale, now))}</p>
      {opensFiles && <p className="text-xs text-white/70">{calendar.event.fileNote}</p>}
      <div className="mt-2 flex flex-wrap items-center gap-2">
        <ChoiceNameContext.Provider value={{ label: words.beforeLabel }}>
          <Select
            value={String(before)}
            options={possible.map((days) => [String(days), words.before(days)])}
            onChange={(days) => setBefore(Number(days))}
          />
        </ChoiceNameContext.Provider>
        <button type="button" className="btn btn-solid" disabled={outcome === 'writing'} onClick={() => void add()}>
          {calendar.event.add}
        </button>
        <button type="button" className="btn btn-ghost" onClick={onClose}>
          {calendar.event.no}
        </button>
      </div>
      {!['asking', 'writing'].includes(outcome) && (
        <p className="mt-2 text-xs text-red-300" role="alert">
          {outcome}
        </p>
      )}
    </div>
  )
}

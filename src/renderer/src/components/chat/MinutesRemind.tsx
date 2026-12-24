import { useState } from 'react'
import { dayWords, reminderDay } from '../../../../shared/deadlines'
import type { MinutesTask } from '../../../../shared/minutes'
import { useReadyFrame } from '../../app/appFrame'
import { useLanguage } from '../../language'
import { ChoiceNameContext } from '../common/choiceName'
import { Select } from '../common/Select'

/** How many days before the reminders can come. */
const BEFORE = [0, 1, 3, 7]

/**
 * The reminders of the ticked tasks, still to add: when each would come, and how many days before. Nothing is written
 * until «Add» is pressed.
 *
 * @param props.tasks the tasks with a day to come
 * @param props.onAdd adds them, that many days before
 * @param props.onClose puts the proposal away
 * @returns the proposal
 */
export function MinutesRemind({
  tasks,
  onAdd,
  onClose
}: {
  tasks: MinutesTask[]
  onAdd: (before: number) => void
  onClose: () => void
}) {
  const { week, calendar } = useLanguage().testi
  const words = week.deadlines
  const [now] = useState(() => new Date())
  // Only what every one of them can have: none is left out without a word.
  const possible = BEFORE.filter((days) => tasks.every(({ day }) => reminderDay(day, days, now)))
  const [before, setBefore] = useState(0)
  // Of the computer that writes it, not of this device: a phone may be talking to a Windows one.
  const { opensFiles } = useReadyFrame().state
  return (
    <div className="mt-2 rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2.5">
      <ul className="space-y-1">
        {tasks.map(({ what, day }, index) => (
          <li key={index} className="break-words">
            {words.preview(what, dayWords(reminderDay(day, before, now) ?? day, words.locale, now))}
          </li>
        ))}
      </ul>
      {opensFiles && <p className="text-xs text-white/70">{calendar.event.fileNote}</p>}
      <div className="mt-2 flex flex-wrap items-center gap-2">
        <ChoiceNameContext.Provider value={{ label: words.beforeLabel }}>
          <Select
            value={String(before)}
            options={possible.map((days) => [String(days), words.before(days)])}
            onChange={(days) => setBefore(Number(days))}
          />
        </ChoiceNameContext.Provider>
        <button type="button" className="btn btn-solid" onClick={() => onAdd(before)}>
          {calendar.event.add}
        </button>
        <button type="button" className="btn btn-ghost" onClick={onClose}>
          {calendar.event.no}
        </button>
      </div>
    </div>
  )
}

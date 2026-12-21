import { useState } from 'react'
import { reminderDay, type ListedDeadline } from '../../../../shared/deadlines'
import { useLanguage } from '../../language'
import { ChoiceNameContext } from '../common/choiceName'
import { Select } from '../common/Select'

/** How many days before a reminder can come, the usual one first. */
const BEFORE = [7, 30, 14, 3, 1, 0]

/**
 * The reminder of a deadline, still to add: how many days before, and what it will say. Nothing is written until
 * «Add» is pressed.
 *
 * @param props.item the deadline
 * @param props.onClose puts the proposal away
 * @returns the proposal, or what came of it
 */
export function DeadlineReminder({ item, onClose }: { item: ListedDeadline; onClose: () => void }) {
  const { week, calendar } = useLanguage().testi
  const words = week.deadlines
  const [now] = useState(() => new Date())
  const possible = BEFORE.filter((days) => reminderDay(item.day, days, now))
  const [before, setBefore] = useState(possible[0] ?? 0)
  const [outcome, setOutcome] = useState<'asking' | 'writing' | 'added' | string>('asking')
  const mac = navigator.platform.startsWith('Mac')

  /** A day in words. */
  const say = (key: string) => {
    const [year, month, day] = key.split('-').map(Number)
    return new Date(year, month - 1, day).toLocaleDateString(words.locale, { day: 'numeric', month: 'long' })
  }

  /** Adds it, and says what went wrong. */
  async function add() {
    setOutcome('writing')
    const done = await window.lume.deadlines?.remind(item.mark, before).catch(() => null)
    setOutcome(done?.ok ? 'added' : (done?.errore ?? words.gone))
  }

  if (outcome === 'added')
    return (
      <p className="mt-1 text-xs text-emerald-400" role="status">
        {mac ? calendar.event.reminder.added : calendar.event.opened}
      </p>
    )
  const day = reminderDay(item.day, before, now)
  return (
    <div className="mt-2 rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2.5">
      <p className="text-sm">
        {day && words.preview(words.reminder(words.kinds[item.kind], item.what, say(item.day)), say(day))}
      </p>
      {!mac && <p className="text-xs text-white/70">{calendar.event.fileNote}</p>}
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

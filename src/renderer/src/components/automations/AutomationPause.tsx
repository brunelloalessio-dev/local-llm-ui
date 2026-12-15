import { useState } from 'react'
import { useNow } from '../common/useNow'
import { useAutomationSheetState } from './automationSheet'

/**
 * Local midnight at the start of a day.
 *
 * @param value The day as `YYYY-MM-DD`.
 * @returns Milliseconds since 1970.
 */
const startOfDay = (value: string): number => {
  const [year, month, day] = value.split('-').map(Number)
  return new Date(year, month - 1, day).getTime()
}

/**
 * A day counted from today, in local time.
 *
 * @param ahead Days after today.
 * @returns The day as `YYYY-MM-DD`.
 */
const dayValue = (ahead: number): string => {
  const date = new Date()
  date.setDate(date.getDate() + ahead)
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}

/**
 * The strip on top of the list: stops every automation until a day, or says they are stopped and
 * offers to resume. With no props: it reads the sheet. Whoever can only look sees the state, without buttons.
 *
 * @returns the strip
 */
export function AutomationPause() {
  const { texts, pausedUntil, onPause, readOnly, automations } = useAutomationSheetState()
  const [choosing, setChoosing] = useState(false)
  const now = useNow(30_000)
  const paused = pausedUntil > now
  if (paused) {
    return (
      <div className="flex flex-wrap items-center gap-2 rounded-2xl bg-white/[0.05] px-3 py-2">
        <p className="min-w-0 flex-1 text-xs leading-5 text-white/70">{texts.pausedUntil(new Date(pausedUntil))}</p>
        {!readOnly && (
          <button type="button" className="btn btn-outline" onClick={() => onPause(0)}>
            {texts.pauseResume}
          </button>
        )}
      </div>
    )
  }
  // Nothing to stop yet, or no right to stop it.
  if (readOnly || !automations.length) return null
  return (
    <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-dashed border-white/20 px-3 py-2">
      <span className="min-w-0 flex-1 text-xs leading-5 text-white/70">{texts.pauseAsk}</span>
      {choosing ? (
        <input
          type="date"
          autoFocus
          aria-label={texts.pauseDate}
          min={dayValue(1)}
          className="field"
          onChange={(event) => {
            if (!event.target.value) return
            onPause(startOfDay(event.target.value))
            setChoosing(false)
          }}
        />
      ) : (
        <button type="button" className="btn btn-outline" onClick={() => setChoosing(true)}>
          {texts.pauseButton}
        </button>
      )}
    </div>
  )
}

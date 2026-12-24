import { useState } from 'react'
import { localDay } from '../../../../shared/dayKey'
import { dateOfDay } from '../../../../shared/digest'
import { DayCalendar } from '../common/DayCalendar'
import { useNow } from '../common/useNow'
import { useAutomationSheetState } from './automationSheet'

/** @returns tomorrow as `yyyy-MM-dd`: the first day the automations can start again */
const tomorrow = (): string => {
  const now = new Date()
  return localDay(new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1))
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
  // ! «Resume» pauses until now, and not «never»: the days of the pause are neither made up for nor missed. By the clock
  // of this strip, which moves every half minute, or it would still say «stopped» for a while.
  if (paused) {
    return (
      <div className="flex flex-wrap items-center gap-2 rounded-2xl bg-white/[0.05] px-3 py-2">
        <p className="min-w-0 flex-1 text-xs leading-5 text-white/70">{texts.pausedUntil(new Date(pausedUntil))}</p>
        {!readOnly && (
          <button type="button" className="btn btn-outline" onClick={() => onPause(now)}>
            {texts.pauseResume}
          </button>
        )}
      </div>
    )
  }
  // Nothing to stop yet, or no right to stop it.
  if (readOnly || !automations.some(({ attiva }) => attiva)) return null
  return (
    <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-dashed border-white/20 px-3 py-2">
      <span className="min-w-0 flex-1 text-xs leading-5 text-white/70">
        {choosing ? texts.pauseDate : texts.pauseAsk}
      </span>
      <button type="button" className="btn btn-outline" aria-expanded={choosing} onClick={() => setChoosing(!choosing)}>
        {choosing ? texts.pauseCancel : texts.pauseButton}
      </button>
      {choosing && (
        <div className="basis-full">
          <DayCalendar
            from={tomorrow()}
            onPick={(day) => {
              onPause(dateOfDay(day).getTime())
              setChoosing(false)
            }}
          />
        </div>
      )}
    </div>
  )
}

import { dayWords } from '../../../../shared/deadlines'
import { WARRANTY_NAME_MAX } from '../../../../shared/limits'
import type { WarrantyCard } from '../../../../shared/warranty'
import { useLanguage } from '../../language'
import { centsText } from '../../../../shared/expenses'
import { ChoiceNameContext } from '../common/choiceName'
import { Select } from '../common/Select'
import { DoubtPick } from './DoubtPick'
import { useWarrantyForm } from './useWarrantyForm'

/** The lengths to choose from, in months. */
const LENGTHS = [6, 12, 24, 36, 60, 120]

/**
 * What was read from a receipt, to correct before it goes in a project. A date that could not be read is asked for.
 *
 * @param props.card what was read
 * @returns the fields and the two buttons
 */
export function WarrantyForm({ card }: { card: WarrantyCard }) {
  const { warranty: words, week } = useLanguage().testi
  const { form, change, doubts, projects, end, now, problem, decide } = useWarrantyForm(card)

  return (
    <div className="mt-3 space-y-3 text-sm">
      <label className="block space-y-1">
        <span className="text-xs text-white/70">{words.what}</span>
        <input
          className="field"
          value={form.what}
          maxLength={WARRANTY_NAME_MAX}
          onChange={(event) => change({ what: event.target.value })}
        />
      </label>
      <div className="grid grid-cols-2 gap-2">
        <label className="block min-w-0 space-y-1">
          <span className="text-xs text-white/70">{words.day}</span>
          <input
            type="date"
            className={`field ${doubts.day ? 'border-accent text-accent' : ''}`}
            value={form.day}
            onChange={(event) => change({ day: event.target.value })}
          />
        </label>
        <label className="block min-w-0 space-y-1">
          <span className="text-xs text-white/70">{words.amount}</span>
          <input
            className={`field ${doubts.cents ? 'border-accent text-accent' : ''}`}
            inputMode="decimal"
            value={form.amount}
            onChange={(event) => change({ amount: event.target.value })}
          />
        </label>
      </div>
      {doubts.day && (
        <DoubtPick
          values={doubts.day.map((day) => dayWords(day, week.deadlines.locale, now))}
          onPick={(index) => change({ day: doubts.day?.[index] ?? '' })}
        />
      )}
      {doubts.cents && (
        <DoubtPick
          values={doubts.cents.map(centsText)}
          onPick={(index) => change({ amount: centsText(doubts.cents?.[index] ?? 0) })}
        />
      )}
      {!form.day && <p className="text-xs text-amber-100/80">{words.noDay}</p>}
      <div className="flex flex-wrap gap-2">
        <ChoiceNameContext.Provider value={{ label: words.length }}>
          <Select
            value={form.months}
            options={LENGTHS.map((months) => [String(months), words.months(months)])}
            onChange={(months) => change({ months })}
          />
        </ChoiceNameContext.Provider>
        <ChoiceNameContext.Provider value={{ label: words.project }}>
          <Select value={form.projectId} options={projects} onChange={(projectId) => change({ projectId })} />
        </ChoiceNameContext.Provider>
      </div>
      {end && <p>{words.until(dayWords(end, week.deadlines.locale, now))}</p>}
      <p className="text-xs text-white/70">{words.legal}</p>
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          className="btn btn-solid"
          disabled={!form.what.trim() || !form.day || Boolean(doubts.day || doubts.cents)}
          onClick={() => void decide(true)}
        >
          {words.keep}
        </button>
        <button type="button" className="btn btn-ghost" onClick={() => void decide(false)}>
          {words.no}
        </button>
      </div>
      {problem && (
        <p role="alert" className="text-xs text-red-300">
          {problem}
        </p>
      )}
    </div>
  )
}

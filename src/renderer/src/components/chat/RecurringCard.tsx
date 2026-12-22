import { Repeat } from 'lucide-react'
import { moneyText } from '../../../../shared/expenses'
import { recurringGrid, type RecurringSpending } from '../../../../shared/recurring'
import { useLanguage } from '../../language'
import { GridActions } from './GridActions'

/**
 * The charges that come back in a bank statement (proposal A of 22/12/2026): what they cost in a year, then one line
 * each, with how often it comes, the last one and whether it went up. The program found and counted them.
 *
 * @param props.found what the statement says
 * @returns the card
 */
export function RecurringCard({ found }: { found: RecurringSpending }) {
  const { lingua, testi } = useLanguage()
  const words = testi.recurring
  const money = (cents: number) => moneyText(cents, lingua)
  /** A day in few figures; the months of the statement in words. */
  const day = (key: string, look: Intl.DateTimeFormatOptions) =>
    new Date(`${key}T00:00:00Z`).toLocaleDateString(words.locale, { ...look, timeZone: 'UTC' })
  const month: Intl.DateTimeFormatOptions = { month: 'short', year: 'numeric' }
  const cells = () => recurringGrid(found, { ...words.columns, ended: words.ended, months: words.every })
  return (
    <section className="answer-card" aria-label={words.title}>
      <p className="card-head">
        <Repeat size={14} aria-hidden="true" />
        {words.title}
        <span className="ml-auto">
          {day(found.from, month)} – {day(found.to, month)}
        </span>
      </p>
      <p className="mt-2 text-2xl font-semibold tabular-nums">{words.perYear(money(found.yearly))}</p>
      <p className="text-xs text-white/70">{words.count(found.rows.length)}</p>
      <ul className="mt-2 divide-y divide-white/10 border-t border-white/10 text-sm leading-6">
        {found.rows.map((row, index) => (
          <li key={`${row.name}-${index}`} className="flex items-start justify-between gap-3 py-2">
            <span className="min-w-0">
              <span className="block break-words">{row.name}</span>
              <span className="block text-xs text-white/70">
                {words.every(row.every)} ·{' '}
                {words.last(day(row.last, { day: '2-digit', month: '2-digit', year: '2-digit' }))}
              </span>
            </span>
            <span className="shrink-0 text-right">
              <span className="block tabular-nums">{money(row.average)} €</span>
              {row.rise && (
                <span className="block text-xs tabular-nums text-amber-100/80">
                  {words.rise(money(row.rise.from), money(row.rise.to))}
                </span>
              )}
              <span className="block text-xs tabular-nums text-white/70">
                {row.ended ? words.ended : words.perYear(money(row.yearly))}
              </span>
            </span>
          </li>
        ))}
      </ul>
      <p className="mt-2 text-xs text-white/70">
        {words.note}
        {found.cut && ` ${words.cut}`}
      </p>
      <GridActions name={words.title} cells={cells} />
    </section>
  )
}

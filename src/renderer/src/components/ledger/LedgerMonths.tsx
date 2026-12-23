import { eurosText } from '../../../../shared/expenses'
import { useLanguage } from '../../language'
import { Hint } from '../common/Hint'
import { useLedgerView } from './ledgerView'

/**
 * The twelve months as bars. A click on one shows only its lines, another click the whole year. No props.
 *
 * @returns the bars
 */
export function LedgerMonths() {
  const { lingua, testi } = useLanguage()
  const words = testi.ledger
  const { year, filter, choose } = useLedgerView()
  const most = Math.max(...year.months, 1)
  const name = (month: number, length: 'long' | 'narrow') =>
    new Date(filter.year, month, 1).toLocaleDateString(testi.week.deadlines.locale, { month: length })
  return (
    <div role="group" aria-label={words.months} className="flex gap-1">
      {year.months.map((cents, index) => {
        const chosen = filter.month === index + 1
        const said = words.month(name(index, 'long'), eurosText(cents, lingua))
        return (
          <Hint key={index} text={said}>
            <button
              type="button"
              aria-label={said}
              aria-pressed={chosen}
              onClick={() => choose({ month: chosen ? undefined : index + 1 })}
              className={`flex min-w-0 flex-1 flex-col items-center gap-1 rounded-md pb-1 pt-2 hover:bg-white/10 ${chosen ? 'bg-white/10' : ''}`}
            >
              <span className="flex h-14 w-full items-end px-1" aria-hidden="true">
                <span
                  className={`w-full rounded-t-sm ${cents ? 'bg-cream' : 'bg-white/10'}`}
                  // The height is the figure itself: a month with little still shows.
                  style={{ height: `${cents ? Math.max(6, (cents / most) * 100) : 2}%` }}
                />
              </span>
              <span className="text-micro uppercase text-white/70" aria-hidden="true">
                {name(index, 'narrow')}
              </span>
            </button>
          </Hint>
        )
      })}
    </div>
  )
}

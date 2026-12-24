import { eurosText } from '../../../../shared/expenses'
import { ledgerGrid } from '../../../../shared/ledger'
import { useLanguage } from '../../language'
import { ChoiceNameContext } from '../common/choiceName'
import { EmptyState } from '../common/EmptyState'
import { Select } from '../common/Select'
import { openSheet } from '../sheet/sheetStore'
import { LedgerFilters } from './LedgerFilters'
import { LedgerMonths } from './LedgerMonths'
import { LedgerRow } from './LedgerRow'
import { useLedgerView } from './ledgerView'

/**
 * What was spent in a year: the total, its months, its categories and its lines, then what is not in the total and why.
 * No props: it reads the ledger around it.
 *
 * @returns the part of the sheet
 */
export function LedgerSpending() {
  const { lingua, testi } = useLanguage()
  const words = testi.ledger
  const { lines, year, years, filter, choose } = useLedgerView()
  if (!lines.length) return <EmptyState title={words.empty} line={words.emptyHint} />
  const { rows, cents, out } = year
  return (
    <div className="space-y-3">
      <div className="flex items-start gap-3">
        <div className="min-w-0 flex-1" role="status" aria-label={words.total}>
          <p className="text-2xl font-semibold tabular-nums">{eurosText(cents, lingua)}</p>
          <p className="text-xs text-white/70">
            {[words.count(rows.length), out.length > 0 && words.outside(out.length)].filter(Boolean).join(' · ')}
          </p>
        </div>
        <ChoiceNameContext.Provider value={{ label: words.year }}>
          <Select
            value={String(filter.year)}
            options={years.map((one) => [String(one), String(one)])}
            onChange={(one) => choose({ year: Number(one) })}
          />
        </ChoiceNameContext.Provider>
      </div>
      <LedgerMonths />
      <LedgerFilters />
      {rows.length ? (
        <ul className="divide-y divide-white/10" aria-label={words.tabs.spending}>
          {rows.map((line, index) => (
            <LedgerRow key={index} line={line} />
          ))}
        </ul>
      ) : (
        <p className="text-white/70">{words.none}</p>
      )}
      {rows.length > 0 && (
        <button
          type="button"
          className="btn btn-outline"
          onClick={() => openSheet(words.sheetName(filter.year), ledgerGrid(rows, words))}
        >
          {words.sheet}
        </button>
      )}
      {out.length > 0 && (
        <section aria-label={words.out}>
          <h3 className="text-ui font-semibold">{words.out}</h3>
          <ul className="divide-y divide-white/10">
            {out.map((line, index) => (
              <LedgerRow key={index} line={line} />
            ))}
          </ul>
        </section>
      )}
    </div>
  )
}

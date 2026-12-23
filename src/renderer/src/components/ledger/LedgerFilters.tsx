import type { LedgerCategory } from '../../../../shared/ledger'
import { useLanguage } from '../../language'
import { useLedgerView } from './ledgerView'

/**
 * The categories with something in the year, one at a time. No props.
 *
 * @returns the chips, or nothing when there is one category only
 */
export function LedgerFilters() {
  const words = useLanguage().testi.ledger
  const { year, filter, choose } = useLedgerView()
  if (year.categories.length < 2) return null
  const chips: (LedgerCategory | undefined)[] = [undefined, ...year.categories]
  return (
    <div className="flex flex-wrap gap-2">
      {chips.map((category) => (
        <button
          key={category ?? 'all'}
          type="button"
          aria-pressed={filter.category === category}
          onClick={() => choose({ category })}
          className={`btn btn-outline ${filter.category === category ? 'bg-white/10' : ''}`}
        >
          {category ? words.categories[category] : words.all}
        </button>
      ))}
    </div>
  )
}

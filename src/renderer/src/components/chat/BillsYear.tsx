import { roundEuros, type YearAhead } from '../../../../shared/billsYear'
import { useLanguage } from '../../language'

/**
 * What the next twelve months of a supply should cost (proposal A of 23/12/2026): a line that opens on the bills it
 * comes from. With too few of them it says how many months are missing, never a guess.
 *
 * @param props.year the estimate, or why there is none
 * @returns the line
 */
export function BillsYear({ year }: { year: YearAhead }) {
  const { testi } = useLanguage()
  const words = testi.bills.year
  const locale = testi.recurring.locale
  const line = 'flex flex-wrap items-baseline justify-between gap-x-3 border-t border-white/10 py-2'
  const day = (key: string) => new Date(`${key}T00:00:00Z`).toLocaleDateString(locale, { timeZone: 'UTC' })
  if (!('cents' in year)) {
    const why = 'missing' in year ? words.missing(year.missing) : 'old' in year ? words.old(day(year.old)) : words.mixed
    return (
      <p className={`mt-2 ${line}`}>
        <span>{words.title}</span>
        <span className="text-xs text-white/70">{why}</span>
      </p>
    )
  }
  return (
    <details className="mt-2">
      <summary className={`cursor-pointer ${line}`}>
        <span className="underline decoration-white/30 underline-offset-4">{words.title}</span>
        <span className="font-semibold tabular-nums">{words.about(roundEuros(year.cents).toLocaleString(locale))}</span>
      </summary>
      <p className="text-xs text-white/70">{words.from(year.documents.length, day(year.from), day(year.to))}</p>
      <ul className="mb-2 mt-1 list-disc pl-5 text-xs text-white/70">
        {year.documents.map((name) => (
          <li key={name} className="break-words">
            {name}
          </li>
        ))}
      </ul>
    </details>
  )
}

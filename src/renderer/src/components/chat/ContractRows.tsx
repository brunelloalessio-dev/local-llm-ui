import { useState } from 'react'
import type { ContractCheck, ContractKind, ContractRow } from '../../../../shared/contract'
import { dayWords } from '../../../../shared/deadlines'
import { useLanguage } from '../../language'

/**
 * One of the five things of a contract: what it says, and under it the words it says it with.
 *
 * @param props.kind which one
 * @param props.check the contract
 * @param props.onOpen what opens the document at a row, or null where it cannot be opened (a project, from the phone)
 * @returns the lines, or that it is not there
 */
export function ContractRows({
  kind,
  check,
  onOpen
}: {
  kind: ContractKind
  check: ContractCheck
  onOpen: (row: ContractRow) => (() => void) | null
}) {
  const { contract: words, week } = useLanguage().testi
  const [now] = useState(() => new Date())
  const rows = check.rows.filter((row) => row.kind === kind)
  return (
    <div className="py-2.5">
      <dt className="font-semibold">{words.kinds[kind]}</dt>
      {!rows.length && <dd className="text-white/70">{check.partial ? words.missingSoFar : words.missing}</dd>}
      {rows.map((row, index) => {
        const open = onOpen(row)
        return (
          <dd key={index} className="mt-1">
            <p>{row.says}</p>
            <p className="mt-0.5 text-xs text-white/70">
              {row.quote && `«${row.quote}» `}
              {open && row.sure && (
                <button
                  type="button"
                  aria-label={words.openAt(row.quote)}
                  className="whitespace-nowrap rounded-full bg-white/10 px-2 py-0.5 text-white hover:bg-white/20"
                  onClick={open}
                >
                  {row.page === null ? words.open : words.page(row.page)}
                </button>
              )}
              {!open && row.page !== null && <span className="whitespace-nowrap">{words.page(row.page)}</span>}
            </p>
            {!row.sure && <p className="mt-0.5 text-xs text-amber-100/80">{words.notSure}</p>}
          </dd>
        )
      })}
      {kind === 'cancel' && check.cancelBy && (
        <dd className="mt-1">{words.cancelBy(dayWords(check.cancelBy, week.deadlines.locale, now))}</dd>
      )}
    </div>
  )
}

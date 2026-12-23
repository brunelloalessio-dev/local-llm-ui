import { dayWords } from '../../../../shared/deadlines'
import { eurosText } from '../../../../shared/expenses'
import type { LedgerLine } from '../../../../shared/ledger'
import { useLanguage } from '../../language'
import { LedgerSource } from './LedgerSource'
import { useLedgerView } from './ledgerView'

/**
 * One thing spent, with its document. One that is not in the total says why.
 *
 * @param props.line the line
 * @returns the row of the list
 */
export function LedgerRow({ line }: { line: LedgerLine }) {
  const { lingua, testi } = useLanguage()
  const words = testi.ledger
  const { now } = useLedgerView()
  const { what, day, project, cents, out, twin, projectId, document, page } = line
  const said = [
    day && dayWords(day, testi.week.deadlines.locale, now),
    project,
    out && words.why[out](twin ?? '')
  ].filter(Boolean)
  return (
    <li className="flex items-baseline gap-3 py-2">
      <span className="min-w-0 flex-1">
        <span className="block break-words">{what}</span>
        <span className="block text-xs text-white/70">{said.join(' · ')}</span>
        <LedgerSource place={{ projectId, name: document, page }} />
      </span>
      <span className={`shrink-0 tabular-nums ${out ? 'text-white/70' : ''}`}>{eurosText(cents, lingua)}</span>
    </li>
  )
}

import { dayWords, daysTo } from '../../../../shared/deadlines'
import { eurosText } from '../../../../shared/expenses'
import { DEADLINE_SOON_DAYS } from '../../../../shared/limits'
import { useLanguage } from '../../language'
import { EmptyState } from '../common/EmptyState'
import { LedgerSource } from './LedgerSource'
import { useLedgerView } from './ledgerView'

/**
 * «Le mie cose»: what was bought, when, for how much, and until when it is under warranty. No props.
 *
 * @returns the list
 */
export function LedgerThings() {
  const { lingua, testi } = useLanguage()
  const words = testi.ledger
  const { things, now } = useLedgerView()
  const say = (day: string) => dayWords(day, testi.week.deadlines.locale, now)
  if (!things.length) return <EmptyState title={words.empty} line={words.thingsHint} />
  return (
    <ul className="divide-y divide-white/10" aria-label={words.tabs.things}>
      {things.map(({ projectId, project, document, what, cents, bought, end }) => {
        const left = daysTo(end, now)
        const soon = left >= 0 && left <= DEADLINE_SOON_DAYS
        return (
          <li key={`${projectId} ${document}`} className="py-2">
            <p className="flex items-baseline gap-3">
              <span className="min-w-0 flex-1 break-words">{what}</span>
              <span className="shrink-0 tabular-nums">
                {cents === null ? (
                  <span className="text-xs text-white/70">{words.noPrice}</span>
                ) : (
                  eurosText(cents, lingua)
                )}
              </span>
            </p>
            <p className="text-xs text-white/70">
              {say(bought)} · {project} ·{' '}
              <span className={soon ? 'text-accent' : ''}>
                {(left < 0 ? words.warrantyOver : words.warranty)(say(end))}
              </span>
            </p>
            <LedgerSource place={{ projectId, name: document, page: null }} />
          </li>
        )
      })}
    </ul>
  )
}

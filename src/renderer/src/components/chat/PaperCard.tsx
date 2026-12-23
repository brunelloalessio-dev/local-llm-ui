import { MailOpen, Receipt } from 'lucide-react'
import { centsText } from '../../../../shared/expenses'
import { isLegal } from '../../../../shared/paper'
import { useLanguage } from '../../language'
import { DoubtPick } from './DoubtPick'
import { PaperActions } from './PaperActions'
import { PaperNotice } from './PaperNotice'
import { PaperWhen } from './PaperWhen'
import { usePaperView } from './paperView'

/**
 * A letter or a bill photographed (proposal A of 23/12/2026): what it says, the sum, by when beside the bit of the photo
 * it comes from, what to do, and three buttons. No props: it reads the paper around it.
 *
 * @returns the card
 */
export function PaperCard() {
  const words = useLanguage().testi.paper
  const { card, form, change, doubts } = usePaperView()
  const Icon = card.kind === 'bill' ? Receipt : MailOpen
  return (
    <section className="answer-card" aria-label={card.name || words.title}>
      <p className="card-head">
        <Icon size={14} className="shrink-0" aria-hidden="true" />
        <span className="shrink-0">{card.name || words.title}</span>
        <span className="ml-auto min-w-0 truncate">{card.from}</span>
      </p>
      {card.says && <p className="mt-3 text-ui">{card.says}</p>}
      {card.cents !== null && (
        <div className="mt-3 text-sm">
          <label className="block space-y-1">
            <span className="text-xs text-white/70">{words.amount}</span>
            <input
              className={`field ${doubts.cents ? 'border-accent text-accent' : ''}`}
              inputMode="decimal"
              value={form.amount}
              onChange={(event) => change({ amount: event.target.value })}
            />
          </label>
          {doubts.cents && (
            <DoubtPick
              values={doubts.cents.map(centsText)}
              onPick={(index) => change({ amount: centsText(doubts.cents?.[index] ?? 0) })}
            />
          )}
        </div>
      )}
      {card.notice && <PaperNotice notice={card.notice} />}
      <PaperWhen />
      {card.todo && (
        <p className="mt-3 text-sm">
          <span className="block text-xs text-white/70">{words.todo}</span>
          {card.todo}
        </p>
      )}
      {isLegal(card) && <p className="mt-3 text-xs text-white/70">{words.legal}</p>}
      <PaperActions />
    </section>
  )
}

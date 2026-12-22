import { ShieldCheck } from 'lucide-react'
import { useLanguage } from '../../language'
import { useAnswer } from './answerView'
import { WarrantyForm } from './WarrantyForm'
import { WarrantyKept } from './WarrantyKept'

/**
 * Under an answer, the receipt of something bought: the fields to correct, then where it went (22/12/2026). Compact,
 * like the other cards. No props: it reads the answer around it.
 *
 * @returns the card, or nothing when the answer has none
 */
export function WarrantyCard() {
  const { message } = useAnswer()
  const words = useLanguage().testi.warranty
  const card = message.warranty
  if (!card) return null
  return (
    <section className="answer-card" aria-label={words.title}>
      <p className="card-head">
        <ShieldCheck size={14} aria-hidden="true" />
        {words.title}
      </p>
      {card.state === 'proposed' && <WarrantyForm card={card} />}
      {card.state === 'kept' && <WarrantyKept card={card} />}
      {card.state === 'dropped' && <p className="mt-2 text-sm">{words.dropped}</p>}
    </section>
  )
}

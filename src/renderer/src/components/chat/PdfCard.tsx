import type { UiMessage } from '../../../../shared/types'
import { useLanguage } from '../../language'
import { PdfProposal } from './PdfProposal'

/**
 * The card under an answer in which the model proposed a PDF made from the attached ones. Nothing is written until
 * «Save PDF…» is pressed; once answered it becomes one line saying what happened.
 *
 * @param props.message the answer carrying the proposal
 * @returns the card, or nothing if the message has no proposal
 */
export function PdfCard({ message }: { message: UiMessage }) {
  const words = useLanguage().testi.pdf
  const card = message.pdf
  if (!card) return null
  if (card.state === 'proposed') return <PdfProposal message={message} card={card} />
  const parts = new Set(card.pages.map((page) => page.part)).size > 1
  const line = card.state === 'dropped' ? words.dropped : (parts ? words.savedParts : words.saved)(card.savedAs ?? '')
  return <p className="mt-3 text-xs text-white/70">{line}</p>
}

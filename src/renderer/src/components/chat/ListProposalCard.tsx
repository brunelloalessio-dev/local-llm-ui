import { useState } from 'react'
import { ListChecks } from 'lucide-react'
import { useLanguage } from '../../language'
import { useTickLists } from '../lists/tickListsState'
import { useAnswer } from './answerView'
import { useOpenChat } from './conversation'

/**
 * The card «Add to the list» under an answer: the things the model proposed for a list to tick. They go
 * in only with the click, from the computer or the phone; afterwards the card says what happened.
 * ? A plain placeholder: the look waits for the proposals of the graphic rules.
 *
 * @returns the card, or nothing when the answer proposed no list
 */
export function ListProposalCard() {
  const { message } = useAnswer()
  const chatId = useOpenChat().conversation?.id ?? ''
  const words = useLanguage().testi.lists
  const { run } = useTickLists()
  const [problem, setProblem] = useState('')
  const proposal = message.listProposal
  if (!proposal) return null

  /**
   * Answers the card.
   *
   * @param choice - add the things, or drop the card
   */
  async function decide(choice: 'aggiungi' | 'no') {
    const failed = await run(() => window.lume.decidiLista(chatId, message.id, choice))
    setProblem(failed)
  }

  return (
    <div className="answer-card">
      <p className="card-head">
        <ListChecks size={14} aria-hidden="true" />
        {words.cardTitle(proposal.list)}
      </p>
      <ul className="mt-3 list-disc space-y-0.5 pl-5 text-sm">
        {proposal.items.map((item) => (
          <li key={item} className="break-words">
            {item}
          </li>
        ))}
      </ul>
      {proposal.state === 'proposed' ? (
        <div className="mt-3 flex flex-wrap gap-2">
          <button type="button" className="btn btn-solid" onClick={() => void decide('aggiungi')}>
            {words.cardAdd(proposal.items.length)}
          </button>
          <button type="button" className="btn btn-ghost" onClick={() => void decide('no')}>
            {words.cardNo}
          </button>
        </div>
      ) : (
        <p className="mt-2 text-sm">
          {proposal.state === 'added' ? words.cardAdded(proposal.list) : words.cardDropped}
        </p>
      )}
      {problem && <p className="mt-2 text-xs text-red-300">{problem}</p>}
    </div>
  )
}

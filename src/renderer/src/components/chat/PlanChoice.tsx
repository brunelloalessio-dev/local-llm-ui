import { useState } from 'react'
import { useLanguage } from '../../language'
import { useChatCommands } from './conversation'

/**
 * The three buttons under a plan that waits for a yes.
 *
 * @param props.messageId the answer carrying the plan
 * @returns Go, Change and No
 */
export function PlanChoice({ messageId }: { messageId: string }) {
  const labels = useLanguage().testi.chat
  const { onPlan, onFollowUp } = useChatCommands()
  const [waiting, setWaiting] = useState(false)
  const quiet = 'rounded-full px-3 py-1 text-xs text-white/60 hover:bg-white/10 disabled:opacity-50'

  /**
   * Records the choice and, for a yes, sends the message that starts the work.
   *
   * @param choice what the user pressed
   */
  async function choose(choice: 'vai' | 'no') {
    setWaiting(true)
    if ((await onPlan(messageId, choice)) && choice === 'vai') onFollowUp(labels.planGo)
    setWaiting(false)
  }

  return (
    <div className="mt-1 flex gap-2">
      <button
        type="button"
        disabled={waiting}
        onClick={() => void choose('vai')}
        className="tono rounded-full px-3 py-1 text-xs font-medium disabled:opacity-50"
      >
        {labels.planGo}
      </button>
      {/* The changes are written in the box: with the switch still on, a new plan comes back. */}
      <button type="button" onClick={() => document.getElementById('messaggio')?.focus()} className={quiet}>
        {labels.planChange}
      </button>
      <button type="button" disabled={waiting} onClick={() => void choose('no')} className={quiet}>
        {labels.planNo}
      </button>
    </div>
  )
}

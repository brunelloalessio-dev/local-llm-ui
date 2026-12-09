import { useState } from 'react'
import { repeatLabel } from '../../../../shared/automations'
import type { UiMessage } from '../../../../shared/types'
import { useLanguage } from '../../language'
import { Candle } from '../automations/Candle'
import { useChatCommands } from './conversation'

/**
 * The card under an answer in which the model proposed an automation. Nothing exists until
 * «Create» is pressed: «Change» opens the proposal in Automations, «No» drops it. Once answered it
 * becomes one line saying what happened.
 *
 * @param props.message the answer carrying the proposal
 * @returns the card, or nothing if the message has no proposal
 */
export function AutomationCard({ message }: { message: UiMessage }) {
  const texts = useLanguage().testi.automations
  const { onAutomation } = useChatCommands()
  const [problem, setProblem] = useState('')
  const [waiting, setWaiting] = useState(false)
  const card = message.automazione
  if (!card) return null

  if (card.stato !== 'proposta') {
    const line = { creata: texts.cardCreated, scartata: texts.cardDropped, cambiata: texts.cardOpened }[card.stato]
    return <p className="mt-3 text-xs text-white/50">{line}</p>
  }

  /**
   * Sends the choice and shows why it did not work.
   *
   * @param choice what the user pressed
   */
  async function choose(choice: 'crea' | 'no' | 'cambia') {
    setWaiting(true)
    setProblem(await onAutomation(message.id, choice))
    setWaiting(false)
  }

  const { proposta } = card
  return (
    <div className="mt-3 rounded-2xl border border-white/10 bg-white/[0.04] px-3 py-2.5">
      <p className="text-xs text-white/45">{texts.cardTitle}</p>
      <div className="mt-1 flex items-center gap-3">
        <Candle lit={false} />
        <div className="min-w-0">
          <span className="block text-2xl leading-7 tabular-nums">{proposta.ora}</span>
          <span className="block truncate text-sm">{proposta.nome}</span>
          <span className="block text-xs text-white/50">{repeatLabel(proposta.giorni, texts)}</span>
        </div>
      </div>
      {/* The whole request, scrolling if long: whoever confirms must be able to read all of it. */}
      <p className="mt-2 max-h-40 overflow-y-auto whitespace-pre-wrap text-xs text-white/60">{proposta.richiesta}</p>
      {problem && <p className="mt-2 text-xs text-red-300">{problem}</p>}
      <div className="mt-2 flex gap-2">
        <button
          type="button"
          disabled={waiting}
          onClick={() => void choose('crea')}
          className="tono rounded-full px-3 py-1 text-xs font-medium disabled:opacity-50"
        >
          {texts.cardCreate}
        </button>
        <button
          type="button"
          disabled={waiting}
          onClick={() => void choose('cambia')}
          className="rounded-full border border-white/20 px-3 py-1 text-xs hover:bg-white/10 disabled:opacity-50"
        >
          {texts.cardChange}
        </button>
        <button
          type="button"
          disabled={waiting}
          onClick={() => void choose('no')}
          className="rounded-full px-3 py-1 text-xs text-white/60 hover:bg-white/10 disabled:opacity-50"
        >
          {texts.cardNo}
        </button>
      </div>
    </div>
  )
}

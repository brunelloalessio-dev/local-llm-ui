import { useEffect, useState } from 'react'
import type { UiMessage } from '../../../../shared/types'
import { minutesLeft } from '../../../../shared/timer'
import { useAnswer } from './answerView'

/** How often the minutes left are counted again, in milliseconds. */
const TICK_MS = 15_000

/**
 * The card under an answer in which the model set a timer: the minutes left, what it is for and
 * «Cancel». Once it rang or was cancelled it becomes one line.
 *
 * @param props.message the answer carrying the timer
 * @returns the card, or nothing if the message has no timer
 */
export function TimerCard({ message }: { message: UiMessage }) {
  const { labels, conversation } = useAnswer()
  const [now, setNow] = useState(() => Date.now())
  const card = message.timer
  const running = card?.state === 'running'
  useEffect(() => {
    if (!running) return
    const id = setInterval(() => setNow(Date.now()), TICK_MS)
    return () => clearInterval(id)
  }, [running])
  if (!card) return null
  const t = labels.timer
  if (!running) return <p className="mt-3 text-xs text-white/50">{card.state === 'done' ? t.done : t.cancelled}</p>
  const time = new Date(card.dueAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
  // A timer for another day says which day: the hour alone would be taken for today.
  const day =
    new Date(card.dueAt).toDateString() === new Date(now).toDateString()
      ? ''
      : new Date(card.dueAt).toLocaleDateString([], { weekday: 'long', day: 'numeric', month: 'short' })
  return (
    <div className="mt-3 flex items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.04] px-3 py-2.5">
      <span className="text-xl" aria-hidden="true">
        ⏱
      </span>
      <div className="min-w-0 flex-1">
        <span className="block text-sm font-medium tabular-nums">
          {t.left(Math.max(1, minutesLeft(card.dueAt, now)))}
        </span>
        <span className="block break-words text-xs text-white/60">
          {card.text ? `${card.text} · ` : ''}
          {t.at(time, day)}
        </span>
      </div>
      <button
        type="button"
        onClick={() => conversation && void window.lume.annullaTimer(conversation.id, message.id)}
        className="btn btn-ghost"
      >
        {t.cancel}
      </button>
    </div>
  )
}

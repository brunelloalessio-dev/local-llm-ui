import { useState } from 'react'
import { Clock } from 'lucide-react'
import { minutesLeft } from '../../../../shared/timer'
import { useLanguage } from '../../language'
import { useNow } from '../common/useNow'
import { useTickLists } from '../lists/tickListsState'
import { useOpenChat } from './conversation'

/** How often the minutes left are counted again, in milliseconds. */
const TICK_MS = 15_000

/**
 * A time said by a step of a recipe: a tap starts a timer that rings on every device; while it runs it shows what is
 * left. The timer is in the chat, so it goes on with the page closed.
 *
 * @param props.minutes how long
 * @param props.label what the timer is for, which is also how the running one is known again
 * @returns the button
 */
export function RecipeTimer({ minutes, label }: { minutes: number; label: string }) {
  const words = useLanguage().testi.recipe
  const { conversation } = useOpenChat()
  // The runner of the lists only brings the new state back: it does as well for a timer.
  const { run } = useTickLists()
  const now = useNow(TICK_MS)
  const [problem, setProblem] = useState('')
  const [starting, setStarting] = useState(false)
  const running = [...(conversation?.messages ?? [])]
    .reverse()
    .find((message) => message.timer?.state === 'running' && message.timer.text === label)?.timer
  // The clock moves every few seconds: just started, it must not say one minute more than asked.
  const left = running ? Math.min(minutes, Math.max(1, minutesLeft(running.dueAt, now))) : 0

  /** Starts it once: a second tap while the computer answers would start another. */
  async function start() {
    if (!conversation) return
    setStarting(true)
    setProblem(await run(() => window.lume.avviaTimer(conversation.id, minutes, label)))
    setStarting(false)
  }

  return (
    <>
      <button
        type="button"
        disabled={!conversation || starting || Boolean(running)}
        aria-label={running ? undefined : words.start(minutes)}
        onClick={() => void start()}
        className="btn btn-outline mx-1 gap-1.5 align-middle tabular-nums"
      >
        <Clock size={14} aria-hidden="true" />
        {running ? words.left(left) : words.minutes(minutes)}
      </button>
      {problem && <span className="text-xs text-red-300">{problem}</span>}
    </>
  )
}

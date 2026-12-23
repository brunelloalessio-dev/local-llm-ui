import { useState } from 'react'
import { daysTo } from '../../../../shared/deadlines'
import type { Minutes } from '../../../../shared/minutes'
import type { AutomationResult } from '../../../../shared/types'
import { useReadyFrame } from '../../app/appFrame'
import { useLanguage } from '../../language'
import { useAnswer } from './answerView'
import { useOpenChat } from './conversation'

/**
 * The card of a meeting: which tasks are ticked, and what its buttons do.
 *
 * @param card - what was read
 * @returns the ticks, the tasks each button would take, whether it is working, what went wrong, and `toList` and `remind`
 */
export function useMinutes(card: Minutes) {
  const words = useLanguage().testi.minutes
  const { mergeSnapshot } = useReadyFrame()
  const { message } = useAnswer()
  const { conversation } = useOpenChat()
  const [now] = useState(() => new Date())
  const [ticked, setTicked] = useState<ReadonlySet<number>>(() => new Set(card.tasks.keys()))
  const [busy, setBusy] = useState(false)
  const [problem, setProblem] = useState('')
  const chosen = [...ticked].sort((a, b) => a - b)

  /** Sends a click. @returns whether it was done */
  async function decide(tasks: number[], goes: { list: true } | { before: number }): Promise<boolean> {
    setBusy(true)
    const done: AutomationResult | null = await window.lume
      .decidiVerbale(conversation?.id ?? '', message.id, { tasks, ...goes })
      .catch(() => null)
    if (done?.state) mergeSnapshot(done.state)
    setBusy(false)
    setProblem(done?.ok ? '' : (done?.errore ?? words.failed))
    return done?.ok === true
  }

  const forList = chosen.filter((at) => !card.tasks[at].listed)
  const forDays = chosen.filter((at) => {
    const { day, reminded } = card.tasks[at]
    return day && !reminded && daysTo(day, now) >= 0
  })
  return {
    now,
    ticked,
    toggle: (at: number) =>
      setTicked((before) => new Set(before.has(at) ? [...before].filter((one) => one !== at) : [...before, at])),
    forList,
    forDays,
    busy,
    problem,
    toList: () => decide(forList, { list: true }),
    remind: (before: number) => decide(forDays, { before })
  }
}

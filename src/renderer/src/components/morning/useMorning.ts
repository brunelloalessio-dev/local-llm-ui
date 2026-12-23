import { useEffect, useState } from 'react'
import type { MorningData, MorningProblem } from '../../../../shared/morning'

/**
 * Reads the page, then what comes from outside when it is still to come.
 *
 * @param show - receives the page, once or twice
 */
async function readPage(show: (page: MorningData) => void): Promise<void> {
  const api = window.lume.morning
  const page = await api?.read().catch(() => null)
  if (!page) return
  show(page)
  if (page.weather.state !== 'wait' && page.news.state !== 'wait') return
  const whole = await api?.online().catch(() => null)
  if (whole) show(whole)
}

/**
 * The page of this morning: read when it opens, then weather and news if they are still to come.
 *
 * @returns the page (null while it is read), whether the model is writing, why it did not, `write` and `again`
 */
export function useMorning() {
  const [data, setData] = useState<MorningData | null>(null)
  const [writing, setWriting] = useState(false)
  const [problem, setProblem] = useState<MorningProblem | null>(null)
  useEffect(() => {
    let live = true
    // The lines may have come while the weather was read: they stay.
    void readPage((page) => live && setData((before) => ({ ...page, lines: page.lines || before?.lines || '' })))
    return () => {
      live = false
    }
  }, [])

  /** Asks the model for the two lines. */
  async function write() {
    setWriting(true)
    setProblem(null)
    const answer = await window.lume.morning?.write().catch(() => ({ data: null, problem: 'model' as const }))
    if (answer?.data) setData(answer.data)
    setProblem(answer?.problem ?? null)
    setWriting(false)
  }
  return { data, writing, problem, write: () => void write(), again: () => readPage(setData) }
}

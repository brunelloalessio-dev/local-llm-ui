// Sends the changes of a kept sheet to the computer, one at a time and in order, without losing the last one.

import { KEPT_TRIES_MAX } from '../../../../shared/limits'

/** What the computer answers: whether the cells are saved. */
export type SaveResult = { ok: boolean }

/** How long the hands must rest before a change is sent, and how long before trying again. */
const PAUSE_MS = 700
const RETRY_MS = 4000

/**
 * Saves a sheet while it is written. It lives on after the sheet is closed, until the last change has arrived.
 *
 * @param start - the cells the computer already has
 * @param send - sends some cells; it rejects when the computer does not answer
 * @param options.onProblem - told when the last change is not saved, and when it is again
 * @param options.pause - waited after a change, in milliseconds
 * @param options.retry - waited before trying again
 * @returns `change` takes the newest cells, `flush` sends them without waiting
 */
export function keptSaver(
  start: string[][],
  send: (grid: string[][]) => Promise<SaveResult>,
  options: { onProblem: (problem: boolean) => void; pause?: number; retry?: number }
) {
  const { onProblem, pause = PAUSE_MS, retry = RETRY_MS } = options
  // `settled` is what the computer last answered about, `wanted` what it should have.
  let [settled, wanted] = [start, start]
  let sending = false
  let troubled = false
  let tries = 0
  let timer: ReturnType<typeof setTimeout> | undefined

  const say = (problem: boolean) => {
    if (problem !== troubled) onProblem(problem)
    troubled = problem
  }
  const wait = (ms: number) => {
    clearTimeout(timer)
    timer = setTimeout(() => void push(), ms)
  }

  /** Sends the newest cells, then again if they changed meanwhile. */
  async function push(): Promise<void> {
    clearTimeout(timer)
    if (sending || wanted === settled) return
    const grid = wanted
    sending = true
    const result = await send(grid).catch(() => null)
    sending = false
    say(!result?.ok)
    if (result) {
      // Refused is an answer too: the same cells would be refused again.
      settled = grid
      tries = 0
      if (wanted !== settled) await push()
    } else if ((tries += 1) < KEPT_TRIES_MAX) wait(retry)
  }

  return {
    change: (grid: string[][]) => {
      if (grid === wanted) return
      wanted = grid
      tries = 0
      wait(pause)
    },
    flush: () => void push()
  }
}

/**
 * A timer the model sets in a chat («remind me in 30 minutes»). When it runs out a line comes back
 * in the same chat and a notification arrives. It reads nothing and writes nothing outside Fioca,
 * so no confirmation is asked: the card under the answer only shows it and can cancel it.
 */
import { TIMER_MAX_MINUTES, TIMER_MIN_MINUTES, TIMER_TEXT_MAX } from './limits'
import { oneLine } from './validate'

/** The name of the tool the model calls. */
export const TIMER_TOOL = 'imposta_timer'

/** The timer as it is saved on the answer that set it. */
export type TimerOnMessage = {
  /** When it runs out, in milliseconds since the epoch. */
  dueAt: number
  /** What to be reminded of; may be empty. */
  text: string
  /** `running` until it rings (`done`) or the person cancels it (`cancelled`). */
  state: 'running' | 'done' | 'cancelled'
}

/**
 * Reads what the model asked for, which is not trusted.
 *
 * @param args - the arguments of the call
 * @param now - the current time, in milliseconds since the epoch
 * @returns the timer, or why it was refused
 * @example timerFromArgs({ minuti: 30, testo: 'Pasta' }, 0) // { timer: { dueAt: 1_800_000, text: 'Pasta', state: 'running' } }
 */
export function timerFromArgs(
  args: Record<string, unknown>,
  now: number
): { timer: TimerOnMessage } | { errore: string } {
  const minutes = Math.round(Number(args.minuti))
  if (!Number.isFinite(minutes) || minutes < TIMER_MIN_MINUTES || minutes > TIMER_MAX_MINUTES)
    return { errore: `minuti deve essere un numero da ${TIMER_MIN_MINUTES} a ${TIMER_MAX_MINUTES}` }
  return { timer: { dueAt: now + minutes * 60_000, text: oneLine(args.testo, TIMER_TEXT_MAX), state: 'running' } }
}

/**
 * The time left, rounded up to the minute so a timer never shows «0».
 *
 * @param dueAt - when it runs out
 * @param now - the current time
 * @returns the minutes left, at least 1 while it runs, 0 once it is due
 */
export function minutesLeft(dueAt: number, now: number): number {
  return dueAt <= now ? 0 : Math.ceil((dueAt - now) / 60_000)
}

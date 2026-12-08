/** The digest request, and the rules of an appointment: when it is due and how often it is retried. */

/** The last run of an appointment: its day, the attempts, whether it worked and when. */
export type RunOutcome = { giorno: string; tentativi: number; fatto: boolean; quando: number }

/** If the computer was asleep, the run happens on wake-up, but no later than this. */
const CATCH_UP_WINDOW = 8 * 3_600_000
/** Minimum wait before trying again. */
const RETRY_PAUSE = 15 * 60_000
const MAX_ATTEMPTS = 3

/** A time written as HH:MM, 24 hours. */
export const VALID_TIME = /^([01]\d|2[0-3]):[0-5]\d$/

/**
 * The request sent to the model for the digest.
 *
 * @param withSources The project has sites to start from.
 */
export function digestPrompt(withSources: boolean): string {
  const opening = withSources ? 'Parti dalle fonti del quaderno, poi cerca il resto in rete' : 'Cerca in rete'
  return `Fammi il digest delle notizie di oggi, in Italia e nel mondo. ${opening}, leggi le pagine utili e cita le fonti.`
}

/**
 * The date in the computer's time zone.
 *
 * @example localDay(new Date(2026, 11, 8)) // '2026-12-08'
 */
export function localDay(when = new Date()): string {
  /** Two digits, with a leading zero. */
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${when.getFullYear()}-${pad(when.getMonth() + 1)}-${pad(when.getDate())}`
}

/** True if one more attempt is allowed today. */
export function hasAttemptsLeft(attempts: number): boolean {
  return attempts < MAX_ATTEMPTS
}

/**
 * The «HH:MM» time on the day of `giorno`, by the computer's clock.
 *
 * @param day Any moment of the wanted day; not changed.
 * @param time HH:MM.
 */
export function atTime(day: Date, time: string): Date {
  const [hours, minutes] = time.split(':').map(Number)
  const when = new Date(day)
  when.setHours(hours, minutes, 0, 0)
  return when
}

/**
 * The rules of an appointment: within 8 hours, once a day, three attempts.
 *
 * @param scheduled Scheduled time.
 * @param now Current time.
 * @param last Outcome of the last run, if any.
 * @returns True if it must start now.
 */
export function isDue(scheduled: Date, now: Date, last?: RunOutcome): boolean {
  const delay = now.getTime() - scheduled.getTime()
  if (delay < 0 || delay > CATCH_UP_WINDOW) return false
  if (last?.giorno !== localDay(scheduled)) return true
  return !last.fatto && hasAttemptsLeft(last.tentativi) && now.getTime() - last.quando >= RETRY_PAUSE
}

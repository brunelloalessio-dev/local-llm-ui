/** The two words a day heading can be. */
export type DayWords = { today: string; yesterday: string }

/** The locale a language code is formatted with: English as written in the UK, so that «Monday 14» keeps that order. */
const localeOf = (language: string): string => (language === 'en' ? 'en-GB' : language)

/** Midnight at the start of the day of `at`. */
const startOfDay = (at: number): number => {
  const day = new Date(at)
  day.setHours(0, 0, 0, 0)
  return day.getTime()
}

/**
 * Whether two moments fall on the same calendar day, in the computer's time zone.
 *
 * @param first - milliseconds since 1970
 * @param second - milliseconds since 1970
 * @returns true for the same day
 */
export function sameDay(first: number, second: number): boolean {
  return startOfDay(first) === startOfDay(second)
}

/**
 * The hour a message was written, for the small line next to it.
 *
 * @param at - when it was written
 * @param language - the language code of the screen
 * @returns for example «09:41»
 */
export function timeLabel(at: number, language: string): string {
  return new Date(at).toLocaleTimeString(localeOf(language), { hour: '2-digit', minute: '2-digit' })
}

/**
 * The heading between two days of a chat: «Oggi», «Ieri», then the weekday and number for the
 * last week, then the date.
 *
 * @param at - a moment of the day to name
 * @param now - the present
 * @param language - the language code of the screen
 * @param words - «today» and «yesterday» in that language
 * @returns the heading
 * @example dayLabel(Date.now() - 86_400_000, Date.now(), 'it', words) // 'Ieri'
 */
export function dayLabel(at: number, now: number, language: string, words: DayWords): string {
  const days = Math.round((startOfDay(now) - startOfDay(at)) / 86_400_000)
  if (days <= 0) return words.today
  if (days === 1) return words.yesterday
  const locale = localeOf(language)
  const date = new Date(at)
  if (days < 7) return date.toLocaleDateString(locale, { weekday: 'long', day: 'numeric' })
  const sameYear = date.getFullYear() === new Date(now).getFullYear()
  return date.toLocaleDateString(locale, { day: 'numeric', month: 'long', ...(sameYear ? {} : { year: 'numeric' }) })
}

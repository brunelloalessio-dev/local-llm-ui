// Spaced review of study cards: a missed card comes back after 1, then 3, then 7 days. Logic only.
// The schedule is kept on the message next to `studyMissed`, so the copies keep it.
import { STUDY_REVIEW_DAYS } from './limits'
import { isObject } from './validate'

/** One card on the schedule. `step` is the index into `STUDY_REVIEW_DAYS`, `at` when it is due (ms). */
export type StudyDue = { i: number; step: number; at: number }

const DAY_MS = 24 * 60 * 60 * 1000

/** When a card is due after the given step, counted from `now`. */
const dueAfter = (step: number, now: number): number => now + STUDY_REVIEW_DAYS[step] * DAY_MS

/**
 * The schedule after one round of answers. A card newly marked missed (re)starts at one day. A card
 * that was missed and is now known moves one step on and is done after the last. Cards that were
 * never missed are left alone.
 *
 * @param schedule The schedule before.
 * @param before The missed cards before the answer.
 * @param after The missed cards after it.
 * @param now The current moment, in milliseconds.
 * @param wrong The card answered wrong just now, if any: it restarts at one day even when it was already missed.
 * @returns the new schedule, sorted by card
 * @example nextSchedule([], [], [2], 0) // [{ i: 2, step: 0, at: 86_400_000 }]
 */
export function nextSchedule(
  schedule: StudyDue[],
  before: number[],
  after: number[],
  now: number,
  wrong?: number
): StudyDue[] {
  const next = new Map(schedule.map((item) => [item.i, item]))
  if (wrong !== undefined && after.includes(wrong)) next.set(wrong, { i: wrong, step: 0, at: dueAfter(0, now) })
  for (const index of after) {
    if (!before.includes(index)) next.set(index, { i: index, step: 0, at: dueAfter(0, now) })
  }
  for (const index of before) {
    const entry = next.get(index)
    if (after.includes(index) || !entry) continue
    if (entry.step + 1 >= STUDY_REVIEW_DAYS.length) next.delete(index)
    else next.set(index, { i: index, step: entry.step + 1, at: dueAfter(entry.step + 1, now) })
  }
  return [...next.values()].sort((a, b) => a.i - b.i)
}

/**
 * The cards due now.
 *
 * @param schedule The schedule.
 * @param now The current moment, in milliseconds.
 * @returns their indexes
 */
export function dueCards(schedule: StudyDue[] | undefined, now: number): number[] {
  return (schedule ?? []).filter((item) => item.at <= now).map((item) => item.i)
}

/**
 * Reads a schedule saved on a message. A card that is not in the deck, a step out of range or a
 * bad time is left out.
 *
 * @param value What was stored, not trusted.
 * @param count How many cards the message has.
 * @returns the schedule, or nothing when it is empty
 */
export function studyDueFrom(value: unknown, count: number): StudyDue[] | undefined {
  if (!Array.isArray(value)) return undefined
  const seen = new Set<number>()
  const list: StudyDue[] = []
  for (const item of value.filter(isObject)) {
    const { i, step, at } = item
    if (!Number.isInteger(i) || !Number.isInteger(step) || !Number.isFinite(at)) continue
    const index = i as number
    const stage = step as number
    if (index < 0 || index >= count || stage < 0 || stage >= STUDY_REVIEW_DAYS.length || seen.has(index)) continue
    seen.add(index)
    list.push({ i: index, step: stage, at: at as number })
  }
  return list.length ? list : undefined
}

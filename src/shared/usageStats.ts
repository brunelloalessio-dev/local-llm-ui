/**
 * What the computer remembers about how the models are used, to show a small summary in the Settings.
 * Only numbers: which model, when, how long it took and how full the context was. No text of any chat.
 */
import { FAILURES_IN_A_ROW, USAGE_DAYS, USAGE_KEEP_DAYS, USAGE_LOG_MAX, USAGE_WEEK_MIN } from './limits'
import type { FeedbackReason } from './feedback'
import { isObject } from './validate'

/**
 * The kinds of request that are counted apart, because models fail on them more than on plain text:
 * photos, documents, long messages, the web (Web on or a search made) and the Coding mode.
 * ! Stored on disk: the names do not change.
 */
export const USE_KINDS = ['photo', 'document', 'long', 'web', 'coding'] as const

/** One kind of request, as `USE_KINDS` lists them. */
export type UseKind = (typeof USE_KINDS)[number]

/** One finished answer. ! Stored on disk: the names do not change. */
export type UseEntry = {
  /** When the answer ended, in milliseconds. */
  at: number
  model: string
  /** How long the model took, in milliseconds. */
  ms: number
  /** Tokens of the whole chat when the answer ended; 0 if the server does not count them. */
  token: number
  /** The kind of request, when it is not plain text. */
  kind?: UseKind
  /** The answer ended with an error: `ms` is then the time until it failed. */
  failed?: true
}

/** The votes a model got on its answers, from the chats still on this computer. */
export type ModelVotes = Record<string, { good: number; bad: number; reasons?: ReasonCount }>

/** How many answers were marked with each reason. */
type ReasonCount = Partial<Record<FeedbackReason, number>>

/** One line of the summary: a model over the last days. */
type UseRow = {
  model: string
  answers: number
  /** Average seconds per answer, 0 with no data. */
  seconds: number
  /** Average tokens of context when the answer ended, 0 with no data. */
  token: number
  good: number
  bad: number
  /** Why the answers marked `bad` were not good, when the person said it. */
  reasons: ReasonCount
  /** Average seconds of the last seven days and of the seven before, when both have enough answers. */
  week?: WeekTimes
  /** The answers that ended in an error, with how many of each kind; absent with none. */
  failures?: Failures
}

/** How many answers of a model failed, and of which kinds. */
export type Failures = { total: number; kinds: Partial<Record<UseKind, number>> }

/** The average seconds per answer of this week and of the week before. */
export type WeekTimes = { now: number; before: number }

/** A change of time smaller than this share is noise: a longer question takes longer. */
const SPEED_CHANGE = 0.25

/**
 * Whether a model got noticeably slower or faster than the week before.
 *
 * @param week - the two averages
 * @returns `slower`, `faster`, or null when the change is small
 * @example speedChange({ now: 14, before: 9 }) // 'slower'
 */
export function speedChange(week: WeekTimes): 'slower' | 'faster' | null {
  if (week.now > week.before * (1 + SPEED_CHANGE)) return 'slower'
  if (week.now < week.before * (1 - SPEED_CHANGE)) return 'faster'
  return null
}

/**
 * The average seconds of one model in the last seven days and in the seven before.
 *
 * @param log - the entries, any order
 * @param model - which model
 * @param now - the current moment, in milliseconds
 * @returns the two averages, or undefined when a week has fewer than `USAGE_WEEK_MIN` answers
 */
function weekTimes(log: UseEntry[], model: string, now: number): WeekTimes | undefined {
  const weeks = [
    { ms: 0, answers: 0 },
    { ms: 0, answers: 0 }
  ]
  for (const entry of log) {
    if (entry.model !== model || entry.failed) continue
    const week = Math.floor((now - entry.at) / (7 * 86_400_000))
    if (week !== 0 && week !== 1) continue
    weeks[week].ms += entry.ms
    weeks[week].answers += 1
  }
  if (weeks.some((week) => week.answers < USAGE_WEEK_MIN)) return undefined
  const [current, before] = weeks.map((week) => Math.round(week.ms / week.answers / 100) / 10)
  return { now: current, before }
}

/** What the screen shows. */
export type UsageSummary = {
  days: number
  rows: UseRow[]
  /** Answers per day, one number for each of the last `days` days, the oldest first. */
  perDay: number[]
}

/**
 * Reads the stored log, checking its shape. A damaged line is dropped, not the whole log.
 *
 * @param value anything read from the file
 * @returns the entries that make sense, the newest `USAGE_LOG_MAX`
 */
export function readUseLog(value: unknown): UseEntry[] {
  if (!Array.isArray(value)) return []
  const entries: UseEntry[] = []
  for (const item of value) {
    if (!isObject(item)) continue
    const { at, model, ms, token, kind, failed } = item
    if (typeof model !== 'string' || !model || !Number.isFinite(at) || !Number.isFinite(ms)) continue
    entries.push({
      at: at as number,
      model: model.slice(0, 200),
      ms: ms as number,
      token: Number.isFinite(token) ? (token as number) : 0,
      ...(USE_KINDS.includes(kind as UseKind) ? { kind: kind as UseKind } : {}),
      ...(failed === true ? { failed: true as const } : {})
    })
  }
  return entries.slice(-USAGE_LOG_MAX)
}

/**
 * Adds one answer to the log and drops what is too old or beyond the limit.
 *
 * @param log - the log so far, oldest first
 * @param entry - the answer that just ended
 * @returns the new log
 */
export function addUse(log: UseEntry[], entry: UseEntry): UseEntry[] {
  const oldest = entry.at - USAGE_KEEP_DAYS * 86_400_000
  return [...log, entry].filter((item) => item.at >= oldest).slice(-USAGE_LOG_MAX)
}

/**
 * The summary per model over the last `USAGE_DAYS` days, the busiest model first. A model with votes
 * but no recent answer still shows, so a vote is never hidden.
 *
 * @param log - the entries, any order
 * @param votes - the votes on the answers still in the chats
 * @param now - the current moment, in milliseconds
 * @returns the summary
 * @example summarizeUse([{ at: 5, model: 'a', ms: 2000, token: 100 }], {}, 10).rows[0].seconds // 2
 */
export function summarizeUse(log: UseEntry[], votes: ModelVotes, now: number): UsageSummary {
  const since = now - USAGE_DAYS * 86_400_000
  const perDay = Array.from({ length: USAGE_DAYS }, () => 0)
  const sums = new Map<string, { answers: number; ms: number; token: number; counted: number }>()
  const failures = new Map<string, Failures>()
  for (const entry of log) {
    if (entry.at < since) continue
    if (entry.failed) {
      const failed = failures.get(entry.model) ?? { total: 0, kinds: {} }
      failed.total += 1
      if (entry.kind) failed.kinds[entry.kind] = (failed.kinds[entry.kind] ?? 0) + 1
      failures.set(entry.model, failed)
      continue
    }
    // Slots of 24 hours counted back from now, so the last one is «the last day».
    const slot = USAGE_DAYS - 1 - Math.floor((now - entry.at) / 86_400_000)
    perDay[Math.max(0, slot)] += 1
    const sum = sums.get(entry.model) ?? { answers: 0, ms: 0, token: 0, counted: 0 }
    sum.answers += 1
    sum.ms += entry.ms
    if (entry.token > 0) {
      sum.token += entry.token
      sum.counted += 1
    }
    sums.set(entry.model, sum)
  }
  const models = new Set([...sums.keys(), ...failures.keys(), ...Object.keys(votes)])
  const rows = [...models].map((model): UseRow => {
    const sum = sums.get(model)
    return {
      model,
      answers: sum?.answers ?? 0,
      seconds: sum?.answers ? Math.round(sum.ms / sum.answers / 100) / 10 : 0,
      token: sum?.counted ? Math.round(sum.token / sum.counted) : 0,
      good: votes[model]?.good ?? 0,
      bad: votes[model]?.bad ?? 0,
      reasons: votes[model]?.reasons ?? {},
      ...(sum ? { week: weekTimes(log, model, now) } : {}),
      ...(failures.has(model) ? { failures: failures.get(model) } : {})
    }
  })
  rows.sort((a, b) => b.answers - a.answers || a.model.localeCompare(b.model))
  return { days: USAGE_DAYS, rows, perDay }
}

/**
 * The models that keep failing on a kind of request: in the last `USAGE_DAYS` days, at least
 * `FAILURES_IN_A_ROW` errors of that kind and more errors than good answers of that kind. «Retry with» leaves
 * them out when the request is of that kind. Only numbers measured here: nothing is guessed from a name.
 *
 * @param log - the entries, any order
 * @param now - the current moment, in milliseconds
 * @returns for each kind with at least one such model, their names
 * @example weakAt([{ at: 1, model: 'a', ms: 1, token: 0, kind: 'photo', failed: true }, …], 2) // { photo: ['a'] }
 */
export function weakAt(log: UseEntry[], now: number): Partial<Record<UseKind, string[]>> {
  const since = now - USAGE_DAYS * 86_400_000
  const counts = new Map<string, { failed: number; good: number }>()
  for (const entry of log) {
    if (entry.at < since || !entry.kind) continue
    const key = `${entry.kind}\n${entry.model}`
    const count = counts.get(key) ?? { failed: 0, good: 0 }
    if (entry.failed) count.failed += 1
    else count.good += 1
    counts.set(key, count)
  }
  const weak: Partial<Record<UseKind, string[]>> = {}
  for (const [key, count] of counts) {
    if (count.failed < FAILURES_IN_A_ROW || count.failed <= count.good) continue
    const [kind, model] = key.split('\n') as [UseKind, string]
    ;(weak[kind] ??= []).push(model)
  }
  return weak
}

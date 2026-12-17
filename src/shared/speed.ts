import { isObject } from './validate'

/** How fast an answer was written, kept on the message to show under its steps. */
export type ReplySpeed = {
  /** Words written each second, rounded; at least 1. */
  perSecond: number
  /** Seconds the model took to load before it began; 0 when it was already in memory. */
  loadSeconds: number
}

/** A word is about three quarters of a token: the count the server gives is in tokens. */
const WORDS_PER_TOKEN = 0.75

/** Under this many seconds of loading the model counts as already in memory. */
const LOAD_NOTICED_SECONDS = 1

/** A figure that is a finite number above zero, or undefined. */
const positive = (value: unknown): number | undefined =>
  typeof value === 'number' && Number.isFinite(value) && value > 0 ? value : undefined

/**
 * Turns what the server counted into the speed to show.
 *
 * @param tokens - tokens written in the round
 * @param genMs - milliseconds spent writing them
 * @param loadMs - milliseconds spent loading the model
 * @returns the speed, or undefined when the server did not count (an OpenAI server, a very short answer)
 * @example speedOf(400, 20_000, 8_000) // { perSecond: 15, loadSeconds: 8 }
 */
export function speedOf(tokens: number, genMs: number, loadMs = 0): ReplySpeed | undefined {
  const count = positive(tokens)
  const time = positive(genMs)
  if (!count || !time) return undefined
  const perSecond = Math.max(1, Math.round((count * WORDS_PER_TOKEN) / (time / 1000)))
  const load = (positive(loadMs) ?? 0) / 1000
  return { perSecond, loadSeconds: load >= LOAD_NOTICED_SECONDS ? Math.round(load) : 0 }
}

/**
 * Checks a speed that came from outside (the disk, a backup).
 *
 * @param value - whatever was stored
 * @returns the speed with sane numbers, or undefined
 */
export function cleanSpeed(value: unknown): ReplySpeed | undefined {
  if (!isObject(value)) return undefined
  const row = value
  const perSecond = positive(row.perSecond)
  if (!perSecond || perSecond > 100_000) return undefined
  const load = positive(row.loadSeconds) ?? 0
  return { perSecond: Math.max(1, Math.round(perSecond)), loadSeconds: Math.min(Math.round(load), 3600) }
}

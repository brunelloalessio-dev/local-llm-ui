/** How long Ollama keeps the model loaded after the last request. Saved with the settings. */
export const MODEL_STAYS = ['5m', '30m', 'forever'] as const

/** One of `MODEL_STAYS`. `forever` stays loaded until Fioca asks Ollama to unload it. */
export type ModelStay = (typeof MODEL_STAYS)[number]

/**
 * Whether a value from disk or from the network is one of the three stays.
 *
 * @param value - the candidate
 * @returns true when it is `5m`, `30m` or `forever`
 * @example isModelStay('30m') // true
 */
export function isModelStay(value: unknown): value is ModelStay {
  return value === '5m' || value === '30m' || value === 'forever'
}

/**
 * The `keep_alive` to send to Ollama. An unknown value stays at 30 minutes, which is what every
 * request already used. This does not touch `num_ctx`: that stays in the request options.
 *
 * @param stay - the setting, or anything that arrived in its place
 * @returns `5m`, `30m`, or `-1` when the model should stay loaded
 * @example ollamaKeepAlive('forever') // -1
 */
export function ollamaKeepAlive(stay: string | undefined): '5m' | '30m' | -1 {
  if (stay === '5m') return '5m'
  if (stay === 'forever') return -1
  return '30m'
}

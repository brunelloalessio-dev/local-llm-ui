import { useEffect, useState } from 'react'
import type { HubModel } from '../../../../shared/huggingFace'
import { HUB_QUERY_MIN } from '../../../../shared/limits'

/** The pause after the last typed letter before the search goes out, in milliseconds. */
const TYPING_PAUSE_MS = 500

/** How the search stands: nothing asked, waiting, answered, or Hugging Face unreachable. */
export type HubState = 'idle' | 'busy' | 'done' | 'offline'

/**
 * The search on Hugging Face of «Download a model»: it waits for a pause in the typing, asks once and
 * ignores an answer that arrives after the text changed. Window only.
 *
 * @param query - what is typed in the search field
 * @returns the models found and how the search stands
 */
export function useHubSearch(query: string): { results: HubModel[]; state: HubState } {
  // What the last search answered, with the text it was for: a newer text makes it out of date.
  const [answer, setAnswer] = useState<{ text: string; results: HubModel[]; offline: boolean } | null>(null)
  const search = window.lume.preparazione?.cercaModelli
  const text = query.trim()
  const active = Boolean(search) && text.length >= HUB_QUERY_MIN
  useEffect(() => {
    if (!search || !active) return
    let current = true
    const timer = window.setTimeout(() => {
      search(text)
        .then((results) => current && setAnswer({ text, results, offline: false }))
        .catch(() => current && setAnswer({ text, results: [], offline: true }))
    }, TYPING_PAUSE_MS)
    return () => {
      current = false
      window.clearTimeout(timer)
    }
  }, [text, active, search])
  if (!active) return { results: [], state: 'idle' }
  if (answer?.text !== text) return { results: [], state: 'busy' }
  return { results: answer.results, state: answer.offline ? 'offline' : 'done' }
}

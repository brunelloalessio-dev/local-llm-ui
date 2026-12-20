import { isLocalOllama } from '../shared/download'
import { readHubResults, type HubModel } from '../shared/huggingFace'
import { HUB_QUERY_MAX, HUB_QUERY_MIN, HUB_RESULTS_MAX, HUB_TIMEOUT_MS } from '../shared/limits'
import { oneLine } from '../shared/validate'
import { getSettings } from './store'

/** The address of the search, replaceable in tests. */
const HUB_URL = process.env.FIOCA_HUB_URL || 'https://huggingface.co'

/**
 * Searches Hugging Face for models Ollama can download. Only the text typed leaves this computer: no
 * cookie, no key, nothing else. Window only (`setup.ts`), never `operations.ts`; with a model server
 * that is not Ollama on this computer it does nothing.
 *
 * @param text - what to search
 * @returns the models found, or an empty list when the text is too short
 * @throws when Hugging Face cannot be reached
 */
export async function searchHub(text: string): Promise<HubModel[]> {
  const query = oneLine(text, HUB_QUERY_MAX)
  if (query.length < HUB_QUERY_MIN || !isLocalOllama(getSettings().ollamaUrl)) return []
  const url = new URL('/api/models', HUB_URL)
  url.searchParams.set('search', query)
  url.searchParams.set('filter', 'gguf')
  url.searchParams.set('sort', 'downloads')
  url.searchParams.set('limit', String(HUB_RESULTS_MAX * 2))
  url.searchParams.append('expand[]', 'gguf')
  url.searchParams.append('expand[]', 'tags')
  const response = await fetch(url, { signal: AbortSignal.timeout(HUB_TIMEOUT_MS), credentials: 'omit' })
  if (!response.ok) throw new Error(`Hugging Face ${response.status}`)
  return readHubResults(await response.json())
}

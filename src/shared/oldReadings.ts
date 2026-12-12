import type { OllamaMessage } from './types'
import { OLD_READING_QUERY_MAX, OLD_READING_TITLE_MAX, OLD_READING_URL_MAX } from './limits'
import { cutText, isObject } from './validate'

/** Said to the model in place of a page it read two messages ago. */
const PAGE_NOTE = 'Testo della pagina tolto per fare spazio: se serve di nuovo, riaprila con fetch_page.'

/**
 * Shortens the web pages and search results read before the last user message.
 * A page stays whole for the answer that read it and for the message after; then only its
 * title and address remain, so the chat keeps room for what comes next.
 * The model server re-reads the chat from the first shortened result on, once; after that
 * the start of the context stays the same.
 *
 * @param transcript - what the model receives, changed in place
 * @returns how many tool results were shortened
 * @example
 * shortenOldReadings(conversation.transcript) // 3
 */
export function shortenOldReadings(transcript: OllamaMessage[]): number {
  let lastUser = transcript.length - 1
  while (lastUser >= 0 && !(transcript[lastUser].role === 'user' && !transcript[lastUser].hidden)) lastUser -= 1
  let shortened = 0
  for (const message of transcript.slice(0, Math.max(0, lastUser))) {
    if (message.role !== 'tool') continue
    const shorter = shortReading(message.tool_name, message.content)
    if (shorter === null) continue
    message.content = shorter
    shortened += 1
  }
  return shortened
}

/**
 * The short form of one tool result, or null when it is not a reading or is already short.
 *
 * @param name - the tool that produced it
 * @param content - its JSON, as the model received it
 * @returns the shorter JSON, or null to leave it as it is
 */
function shortReading(name: string | undefined, content: string): string | null {
  if (name !== 'fetch_page' && name !== 'web_search') return null
  let payload: unknown
  try {
    payload = JSON.parse(content)
  } catch {
    return null
  }
  if (!isObject(payload)) return null
  if (name === 'fetch_page') {
    if (!('content' in payload)) return null
    return JSON.stringify({
      url: cutText(payload.url, OLD_READING_URL_MAX),
      title: cutText(payload.title, OLD_READING_TITLE_MAX),
      nota: PAGE_NOTE
    })
  }
  if (!Array.isArray(payload.results) || payload.results.every((row) => isObject(row) && !('snippet' in row)))
    return null
  const results = payload.results
    .filter(isObject)
    .map((row) => ({ title: cutText(row.title, OLD_READING_TITLE_MAX), url: cutText(row.url, OLD_READING_URL_MAX) }))
  return JSON.stringify({ query: cutText(payload.query, OLD_READING_QUERY_MAX), results })
}

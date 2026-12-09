import { CALENDAR_FEED_MAX_BYTES, CALENDAR_FEED_TIMEOUT_MS } from '../shared/limits'
import { feedUrl, readingFromFeed } from '../shared/ics'
import type { CalendarReading } from '../shared/calendar'

/**
 * Reads the body only up to the limit, so a huge calendar cannot fill the memory.
 *
 * @param response - the answer of the address
 * @returns the text, or null when it is larger than the limit
 */
async function limitedText(response: Response): Promise<string | null> {
  const declared = Number(response.headers.get('content-length'))
  if (Number.isFinite(declared) && declared > CALENDAR_FEED_MAX_BYTES) return null
  const reader = response.body?.getReader()
  if (!reader) return null
  const chunks: Uint8Array[] = []
  let size = 0
  for (;;) {
    const { done, value } = await reader.read()
    if (done) break
    if (!value) continue
    size += value.byteLength
    // Stop before a huge calendar is kept: the rest is never read.
    if (size > CALENDAR_FEED_MAX_BYTES) {
      await reader.cancel()
      return null
    }
    chunks.push(value)
  }
  return Buffer.concat(chunks).toString('utf8')
}

/**
 * Reads the events of a private calendar address between two days counted from today.
 * ! The address is a secret: it is not written in the error, nor sent to the model.
 *
 * @param rawUrl - the saved address
 * @param first - the first day
 * @param last - the last day
 * @param signal - Stop ends the reading
 * @returns the events, or why they could not be read
 */
export async function readCalendarFeed(
  rawUrl: string,
  first: number,
  last: number,
  signal: AbortSignal
): Promise<CalendarReading> {
  const url = feedUrl(rawUrl)
  if (!url || signal.aborted) return { error: 'internal' }
  const timer = new AbortController()
  const timeout = setTimeout(() => timer.abort(), CALENDAR_FEED_TIMEOUT_MS)
  const stop = () => timer.abort()
  signal.addEventListener('abort', stop)
  try {
    const response = await fetch(url, { signal: timer.signal, redirect: 'follow' })
    if (signal.aborted) return { error: 'internal' }
    // A redirect that leaves https would send the secret address to somewhere else.
    if (!response.ok || !response.url.startsWith('https:')) return { error: 'internal' }
    const text = await limitedText(response)
    // A login page or an error would otherwise look like a calendar with no events.
    if (!text || !text.includes('BEGIN:VCALENDAR')) return { error: 'internal' }
    return readingFromFeed(text, first, last)
  } catch {
    if (signal.aborted) return { error: 'internal' }
    return timer.signal.aborted ? { error: 'timeout' } : { error: 'internal' }
  } finally {
    clearTimeout(timeout)
    signal.removeEventListener('abort', stop)
  }
}

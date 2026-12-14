import { SEARXNG_URL_MAX } from './limits'

/**
 * Cleans the address of a SearXNG server typed in Settings.
 *
 * @param value - what was typed, not trusted
 * @returns the address with no trailing slash, or '' if it is empty or is not http or https
 * @example searxngAddress(' http://192.168.1.5:8080/ ') // 'http://192.168.1.5:8080'
 */
export function searxngAddress(value: unknown): string {
  if (typeof value !== 'string') return ''
  const text = value.trim().replace(/\/+$/, '')
  if (!text || text.length > SEARXNG_URL_MAX) return ''
  try {
    const url = new URL(text)
    return url.protocol === 'http:' || url.protocol === 'https:' ? text : ''
  } catch {
    return ''
  }
}

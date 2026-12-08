import { isIP } from 'net'
import { hostname } from 'os'

/**
 * The home network stays open, but a website visited in a browser must not be able to use
 * Fioca. Two checks: the name used to reach the server, and who is sending.
 */

/** Name endings that only exist inside a private network. */

const HOME_SUFFIXES = ['.local', '.lan', '.home.arpa', '.ts.net']

/**
 * Whether the `Host` of a request may be served: an outside site must not be able to point
 * a name of its own at this computer (DNS rebinding).
 *
 * @param host - the header value, possibly with a port
 * @returns true for IPs, home names and this computer's name
 * @example isAllowedHost('evil.example.com') // false
 */
export function isAllowedHost(host: string): boolean {
  let name = ''
  try {
    name = new URL(`http://${host}`).hostname.toLowerCase()
  } catch {
    return false
  }
  name = name.replace(/^\[|\]$/g, '').replace(/\.$/, '')
  if (!name) return false
  if (isIP(name)) return true
  // A name without dots cannot be registered on the internet: it must be a home one.
  if (!name.includes('.')) return true
  return HOME_SUFFIXES.some((suffix) => name.endsWith(suffix)) || name === hostname().toLowerCase()
}

/**
 * Whether a web page may call the server: Fioca's public page, or the page served by this
 * same address.
 *
 * @param origin - the `Origin` header
 * @param host - the `Host` header
 * @param publicPage - address of the public page
 * @returns true if allowed
 */
export function isAllowedOrigin(origin: string, host: string, publicPage: string): boolean {
  if (origin === publicPage.replace(/\/$/, '')) return true
  try {
    return Boolean(host) && new URL(origin).host === host
  } catch {
    return false
  }
}

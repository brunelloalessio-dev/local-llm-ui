import { isIP } from 'net'
import { hostname } from 'os'

/**
 * The home network stays open, but a website visited in a browser must not be able to use
 * Fioca. Two checks: the name used to reach the server, and who is sending.
 */

/** Name endings that only exist inside a private network. */

const DI_CASA = ['.local', '.lan', '.home.arpa', '.ts.net']

/**
 * Whether the `Host` of a request may be served: an outside site must not be able to point
 * a name of its own at this computer (DNS rebinding).
 *
 * @param host - the header value, possibly with a port
 * @returns true for IPs, home names and this computer's name
 * @example hostAmmesso('evil.example.com') // false
 */
export function hostAmmesso(host: string): boolean {
  let nome = ''
  try {
    nome = new URL(`http://${host}`).hostname.toLowerCase()
  } catch {
    return false
  }
  nome = nome.replace(/^\[|\]$/g, '').replace(/\.$/, '')
  if (!nome) return false
  if (isIP(nome)) return true
  // A name without dots cannot be registered on the internet: it must be a home one.
  if (!nome.includes('.')) return true
  return DI_CASA.some((coda) => nome.endsWith(coda)) || nome === hostname().toLowerCase()
}

/**
 * Whether a web page may call the server: Fioca's public page, or the page served by this
 * same address.
 *
 * @param origin - the `Origin` header
 * @param host - the `Host` header
 * @param paginaPubblica - address of the public page
 * @returns true if allowed
 */
export function origineAmmessa(origin: string, host: string, paginaPubblica: string): boolean {
  if (origin === paginaPubblica.replace(/\/$/, '')) return true
  try {
    return Boolean(host) && new URL(origin).host === host
  } catch {
    return false
  }
}

/**
 * The list of «other computers»: other Macs or PCs of the same home that run Fioca, so a phone can jump
 * from one to the next. Logic only. ! An address is accepted only if it stays in the house (a `.local` name or a
 * private IPv4): otherwise the list could be used to send a phone to a site that only looks like Fioca.
 */
import { PEERS_MAX, PEER_NAME_MAX } from './limits'
import { isObject, oneLine } from './validate'

/** Another computer: a name to read and where to find it. */
export type Peer = { name: string; address: string }

/** The port Fioca listens on unless told otherwise. */
export const DEFAULT_PORT = 8787

const LOCAL_NAME = /^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+local$/
const IPV4 = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/

/** True for 10.x.x.x, 172.16-31.x.x and 192.168.x.x. */
function isPrivateIp(host: string): boolean {
  const match = IPV4.exec(host)
  if (!match) return false
  const [a, b, c, d] = match.slice(1).map(Number)
  if ([a, b, c, d].some((part) => part > 255)) return false
  return a === 10 || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168)
}

/**
 * An address typed by a person, cleaned up.
 *
 * @param value What was written: `lume-studio.local`, `192.168.1.20:8787`, even with `http://` in front.
 * @returns `host` or `host:port`, in lower case; or an empty string if it is not an address in the house.
 * @example peerAddress('http://Lume-Studio.local:8787/') // 'lume-studio.local:8787'
 */
export function peerAddress(value: unknown): string {
  const text = oneLine(value, 120)
    .toLowerCase()
    .replace(/^http:\/\//, '')
    .replace(/\/+$/, '')
  const match = /^([a-z0-9.-]+)(?::(\d{1,5}))?$/.exec(text)
  if (!match) return ''
  const [, host, port] = match
  if (port && (Number(port) < 1 || Number(port) > 65_535)) return ''
  return LOCAL_NAME.test(host) || isPrivateIp(host) ? text : ''
}

/**
 * The list from settings or from the network: only valid entries, no repeats, no more than `PEERS_MAX`.
 *
 * @param value Anything.
 * @returns The clean list.
 */
export function normalizePeers(value: unknown): Peer[] {
  if (!Array.isArray(value)) return []
  const out: Peer[] = []
  for (const item of value) {
    if (!isObject(item)) continue
    const address = peerAddress(item.address)
    const name = oneLine(item.name, PEER_NAME_MAX) || address
    if (address && !out.some((peer) => peer.address === address)) out.push({ name, address })
    if (out.length === PEERS_MAX) break
  }
  return out
}

/**
 * Where a tap on a computer goes.
 *
 * @param peer The computer.
 * @param ownPort The port of the page being used, when the address has none.
 * @returns A full `http://` address.
 */
export function peerLink(peer: Peer, ownPort: string): string {
  const withPort = peer.address.includes(':') ? peer.address : `${peer.address}:${ownPort || DEFAULT_PORT}`
  return `http://${withPort}/`
}

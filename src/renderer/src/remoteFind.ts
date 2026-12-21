// Finding the computer where Fioca runs, from a browser on the home network: the address in a link,
// the one saved, the usual names, then the addresses of the network. Used by `remoteClient.ts`.
// ! The `lume-…` keys are already stored on people's phones: do not rename them.

const PORT = 8787
export const SERVER_KEY = 'lume-server'
export const CODE_KEY = 'lume-codice'
const KNOWN_URLS = ['http://127.0.0.1:8787', 'http://localhost:8787', 'http://lume.local:8787']

/**
 * Decodes the access data carried by a link: base64url of a small JSON.
 *
 * @param payload Value of `accesso=` in the address.
 * @returns Server address and code, or null if the value is not valid.
 */
function decodeAccess(payload: string): { url?: string; token?: string } | null {
  try {
    const b64 = payload.replace(/-/g, '+').replace(/_/g, '/')
    const pad = b64.length % 4 === 0 ? '' : '='.repeat(4 - (b64.length % 4))
    const bytes = Uint8Array.from(atob(b64 + pad), (c) => c.charCodeAt(0))
    const data = JSON.parse(new TextDecoder().decode(bytes)) as { url?: string; token?: string }
    if (!data || typeof data !== 'object') return null
    return data
  } catch {
    return null
  }
}

/**
 * Takes address and code from a link opened with `#accesso=…`, stores them
 * and removes them from the address bar, so the code is not left in sight.
 */
function readAccessHash(): void {
  const match = location.hash.match(/(?:^#|[?&])accesso=([^&]+)/)
  if (!match) return
  const data = decodeAccess(decodeURIComponent(match[1]))
  if (data?.token) localStorage.setItem(CODE_KEY, data.token)
  if (data?.url) localStorage.setItem(SERVER_KEY, data.url)
  history.replaceState(null, '', location.pathname + location.search)
}

/**
 * The access code this browser holds.
 *
 * @returns The code, or an empty string.
 */
export function savedCode(): string {
  return localStorage.getItem(CODE_KEY) || ''
}

// Runs on import, before anything tries to reach the computer.
readAccessHash()

/** Kind of network address, as the browser classifies it for requests from a public page. */
type AddressSpace = 'local' | 'loopback'

/**
 * Says whether an address is this very device or another one at home.
 *
 * @param url Server address.
 * @returns `loopback` for this device, `local` otherwise.
 */
export function addressSpaceOf(url: string): AddressSpace {
  return /127\.0\.0\.1|localhost/.test(url) ? 'loopback' : 'local'
}

/**
 * Asks an address whether Fioca is there, giving up after 700 ms.
 *
 * @param url Server address, without a final slash.
 * @returns `ok` if it is Fioca, `codice` if it asks for an access code.
 */
async function probe(url: string): Promise<{ ok: boolean; codice: boolean }> {
  const controller = new AbortController()
  const timer = window.setTimeout(() => controller.abort(), 700)
  try {
    // ! `targetAddressSpace` lets a public https page ask the home network, after a permission. Keep it on every request.
    const response = await fetch(`${url}/api/health`, {
      signal: controller.signal,
      targetAddressSpace: addressSpaceOf(url)
    } as RequestInit)
    if (!response.ok) return { ok: false, codice: false }
    const body = (await response.json()) as { ok?: boolean; name?: string; codice?: boolean }
    return { ok: body.ok === true && body.name === 'lume', codice: body.codice === true }
  } catch {
    return { ok: false, codice: false }
  } finally {
    window.clearTimeout(timer)
  }
}

/**
 * Says whether Fioca answers at an address.
 *
 * @param url Server address.
 * @returns True if it does.
 */
async function isAlive(url: string): Promise<boolean> {
  const result = await probe(url)
  return result.ok
}

/**
 * Says whether the user still has to give this computer's access code.
 *
 * @param url Server address.
 * @returns True if the computer answers, wants a code and this browser has none.
 */
export async function needsCode(url: string): Promise<boolean> {
  const result = await probe(url)
  return result.ok && result.codice && !savedCode()
}

/**
 * Says whether an IPv4 address belongs to a private network, such as a home one.
 *
 * @param ip Address in dotted form.
 * @returns True for 10.x, 192.168.x and 172.16–31.x.
 */
function isPrivate(ip: string): boolean {
  const parts = ip.split('.').map(Number)
  const a = parts[0]
  const b = parts[1]
  if (a === 10) return true
  if (a === 192 && b === 168) return true
  if (a === 172 && b >= 16 && b <= 31) return true
  return false
}

/**
 * Finds the private addresses of this device by looking at its WebRTC candidates,
 * as a page has no other way. Many browsers hide them, and then the list is empty.
 *
 * @returns The addresses found within 800 ms.
 */
function localAddresses(): Promise<string[]> {
  return new Promise((resolve) => {
    const found = new Set<string>()
    let closed = false
    /** Closes the connection and answers, only once. */
    const finish = () => {
      if (closed) return
      closed = true
      try {
        pc.close()
      } catch {
        /* already closed */
      }
      resolve([...found])
    }
    const pc = new RTCPeerConnection({ iceServers: [] })
    pc.createDataChannel('lume')
    pc.onicecandidate = (event) => {
      if (!event.candidate) {
        finish()
        return
      }
      const match = event.candidate.candidate.match(/(\d+\.\d+\.\d+\.\d+)/)
      if (match && isPrivate(match[1])) found.add(match[1])
    }
    void pc.createOffer().then((offer) => pc.setLocalDescription(offer))
    window.setTimeout(finish, 800)
  })
}

/**
 * Tries many addresses, 24 at a time, and stops at the first where Fioca answers.
 *
 * @param url Addresses to try, the likeliest first.
 * @returns The first that answers, or null.
 */
async function firstAlive(url: string[]): Promise<string | null> {
  let found: string | null = null
  const queue = [...url]
  const workers = Array.from({ length: Math.min(24, Math.max(queue.length, 1)) }, async () => {
    while (!found && queue.length) {
      const candidate = queue.shift()
      if (!candidate || found) return
      if (await isAlive(candidate)) found = candidate
    }
  })
  await Promise.all(workers)
  return found
}

// The search under way, so that two callers do not scan the network twice.
let searching: Promise<string | null> | null = null

/**
 * Looks for the computer, scanning the whole home network if needed.
 *
 * @returns Its address, or null if not found.
 */
export function findServer(): Promise<string | null> {
  if (searching) return searching
  searching = search().finally(() => {
    searching = null
  })
  return searching
}

/**
 * Whether this page came from a computer with Fioca, and not from the public page: over HTTP at home, or over HTTPS
 * on a port of its own, as the paired computers open it.
 */
const servedByFioca = (): boolean => location.protocol === 'http:' || location.port !== ''

/**
 * The light search, which can be repeated: only the likely addresses, not the whole network.
 *
 * @returns The address that answers, or null.
 */
export async function recheckServer(): Promise<string | null> {
  // A page served by Fioca talks to its own address, even on another port.
  if (servedByFioca() && (await isAlive(location.origin))) return location.origin
  const saved = localStorage.getItem(SERVER_KEY)
  return firstAlive([...(saved ? [saved] : []), ...KNOWN_URLS])
}

/**
 * The full search: likely addresses first, then every host of each local /24 network.
 *
 * @returns The address that answers, or null.
 */
async function search(): Promise<string | null> {
  const direct = await recheckServer()
  if (direct) return direct
  const local = await localAddresses()
  const network = new Set<string>()
  for (const ip of local) {
    const pieces = ip.split('.')
    const prefix = pieces.slice(0, 3).join('.')
    for (let host = 1; host <= 254; host += 1) network.add(`http://${prefix}.${host}:${PORT}`)
  }
  if (!network.size) return null
  return firstAlive([...network])
}

/**
 * Reads the browser permission to reach the local network.
 *
 * @returns `prompt` or `denied` as the browser says, `granted` for anything else,
 *   `unknown` where the browser does not know this permission.
 */
export async function networkPermission(): Promise<'granted' | 'prompt' | 'denied' | 'unknown'> {
  try {
    const status = await navigator.permissions.query({ name: 'local-network' as PermissionName })
    if (status.state === 'prompt' || status.state === 'denied') return status.state
    return 'granted'
  } catch {
    return 'unknown'
  }
}

// ! Outside `createRemoteApi`: subscribers stay even when the client is rebuilt with another address.

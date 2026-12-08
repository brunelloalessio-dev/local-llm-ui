import { OPERATION_NAMES, OPERATIONS, type OperationName, type Operation } from '../../shared/operations'
import type { ChatEvent, ChatStart, LumeApi, RemoteInfo } from '../../shared/types'
import { TESTI } from '../../shared/lingue/index'

/** The errors in the language of the screen: the page writes it on its root element. */
const pageTexts = () => TESTI[document.documentElement.lang === 'en' ? 'en' : 'it']
/** The error messages among them. */
const pageErrors = () => pageTexts().errors

/**
 * The bridge used when the interface runs in a browser: the same `LumeApi` as the window,
 * made of requests to the computer where Fioca runs.
 */
// ! The `lume-…` keys are already stored on people's phones: do not rename them.
const PORT = 8787
const SERVER_KEY = 'lume-server'
const CODE_KEY = 'lume-codice'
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
export function readAccessHash(): void {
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
function addressSpaceOf(url: string): AddressSpace {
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
 * The light search, which can be repeated: only the likely addresses, not the whole network.
 *
 * @returns The address that answers, or null.
 */
export async function recheckServer(): Promise<string | null> {
  // A page served by Fioca talks to its own address, even on another port.
  if (location.protocol === 'http:' && (await isAlive(location.origin))) return location.origin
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

/** In a browser, forgets the stored address and reloads the page to search again. */
export function forgetServer(): void {
  if (window.lume?.kind !== 'remote') return
  localStorage.removeItem(SERVER_KEY)
  window.location.reload()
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
const listeners = new Set<(event: ChatEvent) => void>()
// The client in use, so that a new one can stop the old one.
let current: { base: string; ferma: () => void } | null = null

/**
 * Builds the `LumeApi` that talks to a computer over HTTP, and stops the previous one.
 *
 * @param url Address of the computer.
 * @returns The api to put in `window.lume`.
 * @example window.lume = createRemoteApi('http://lume.local:8787')
 */
export function createRemoteApi(url: string): LumeApi {
  const base = url.replace(/\/$/, '')
  current?.ferma()
  let stopped = false
  // `cursor` is the number of the last event received, `gap` says some may have been missed,
  // `pollTimer` is the timer of the next poll and `polling` is true while one is running.
  let cursor: number | null = null
  let gap = false
  let pollTimer: number | null = null
  let polling = false

  /** Hands an event to everyone who is listening. */
  const emit = (event: ChatEvent) => listeners.forEach((fn) => fn(event))

  /**
   * Plans the next poll in place of the one already planned. None if nobody listens.
   *
   * @param delay Delay in milliseconds.
   */
  function schedulePoll(delay: number): void {
    if (pollTimer !== null) window.clearTimeout(pollTimer)
    pollTimer = listeners.size && !stopped ? window.setTimeout(() => void poll(), delay) : null
  }

  current = {
    base,
    /** Ends the polling of this client for good. */
    ferma: () => {
      stopped = true
      if (pollTimer !== null) window.clearTimeout(pollTimer)
      pollTimer = null
    }
  }

  /**
   * Follows the computer's answers, also those started from another device.
   * Asks for the events after the last one received, often while an answer is being written.
   */
  async function poll(): Promise<void> {
    if (polling || stopped) return
    polling = true
    let delay = 2000
    try {
      const reply = await call<{
        items?: { n: number; event: ChatEvent }[]
        ultimo: number
        primo: number
        inCorso?: unknown
      }>(`/api/chat/poll?after=${cursor ?? -1}`)
      if (stopped) return
      // After an interruption, or if the computer has already dropped some pieces, read the whole state again.
      if (cursor !== null && (gap || reply.ultimo < cursor || reply.primo > cursor + 1)) {
        cursor = reply.ultimo
        emit({ type: 'risincronizza' })
      } else if (cursor === null) {
        cursor = reply.ultimo
        if (reply.inCorso) emit({ type: 'risincronizza' })
      } else {
        for (const item of reply.items || []) {
          cursor = item.n
          emit(item.event)
        }
      }
      gap = false
      if (reply.inCorso) delay = 400
    } catch {
      gap = true
    } finally {
      polling = false
      schedulePoll(delay)
    }
  }

  // A phone picked up again has missed some pieces.
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState !== 'visible' || !listeners.size) return
    gap = true
    schedulePoll(0)
  })

  /**
   * Adds the access code to a request, if there is one.
   *
   * @param init Options for `fetch`.
   * @returns The same options with the `Authorization` header.
   */
  function withCode(init?: RequestInit): RequestInit {
    const code = savedCode()
    if (!code) return init || {}
    const headers = new Headers(init?.headers)
    headers.set('Authorization', `Bearer ${code}`)
    return { ...init, headers }
  }

  /**
   * One request to the computer.
   *
   * @param path Path starting with `/api/`.
   * @param init Options for `fetch`.
   * @param timeout Milliseconds before giving up.
   * @returns The JSON of the answer.
   * @throws If the computer is unreachable or answers with an error. The error carries
   *   `occupato` true when another answer is already being written.
   */
  async function call<T>(path: string, init?: RequestInit, timeout = 12_000): Promise<T> {
    let response: Response
    const abort = new AbortController()
    const timer = window.setTimeout(() => abort.abort(), timeout)
    const options = withCode(init)
    try {
      response = await fetch(`${base}${path}`, {
        ...options,
        signal: abort.signal,
        targetAddressSpace: addressSpaceOf(base)
      } as RequestInit)
    } catch {
      throw new Error(pageErrors().cannotReach)
    } finally {
      window.clearTimeout(timer)
    }
    // The code is no longer valid: drop it and start again from the access screen.
    if (response.status === 401) {
      localStorage.removeItem(CODE_KEY)
      window.location.reload()
      throw new Error(pageErrors().needLinkFromSettings)
    }
    if (!response.ok) {
      const body = (await response.json().catch(() => null)) as { error?: string; occupato?: boolean } | null
      throw Object.assign(new Error(body?.error || pageErrors().computerFailed), {
        occupato: body?.occupato === true
      })
    }
    return response.json() as Promise<T>
  }

  // Every operation of the shared table becomes a method that makes its request.
  const operations = Object.fromEntries(
    OPERATION_NAMES.map((name) => {
      const { metodo: method, percorso: path, corpo: body, attesa: timeout } = OPERATIONS[name] as Operation
      return [
        name,
        (...args: unknown[]) =>
          call(path, method === 'POST' ? { method: 'POST', body: JSON.stringify(body(...args)) } : undefined, timeout)
      ]
    })
  )

  /** What the phone does its own way, instead of asking the computer. */
  const own: Omit<LumeApi, OperationName> = {
    kind: 'remote',
    startChat: (request: ChatStart) => {
      void (async () => {
        try {
          const started = await call<{ after?: number }>('/api/chat', { method: 'POST', body: JSON.stringify(request) })
          // If nothing was being followed yet, start from where this answer begins.
          cursor ??= started.after ?? null
          schedulePoll(200)
        } catch (error) {
          const busy = (error as { occupato?: boolean }).occupato === true
          emit({
            type: 'error',
            conversationId: request.conversationId,
            messageId: request.assistantId,
            message: error instanceof Error ? error.message : `${pageErrors().unreachable}.`,
            occupato: busy,
            // `perso`: the message did not get through, so the screen keeps it to send again.
            perso: !busy
          })
        }
      })()
    },
    stopChat: () => {
      const options = withCode({ method: 'POST' })
      void fetch(`${base}/api/chat/stop`, {
        ...options,
        targetAddressSpace: addressSpaceOf(base)
      } as RequestInit)
        .then(() => schedulePoll(100))
        .catch(() => undefined)
    },
    onChatEvent: (callback) => {
      listeners.add(callback)
      schedulePoll(0)
      return () => {
        listeners.delete(callback)
        if (!listeners.size && pollTimer !== null) window.clearTimeout(pollTimer)
      }
    },
    onCommand: () => () => undefined,
    // The phone offers its share sheet; elsewhere the file is downloaded.
    salvaFile: async (defaultName, content) => {
      const name = `${
        (defaultName || 'lume-archivio')
          .replace(/[^\p{L}\p{N}\s._-]+/gu, '')
          .trim()
          .slice(0, 60) || 'lume-archivio'
      }.json`.replace(/\.json\.json$/, '.json')
      const file = new File([content.endsWith('\n') ? content : `${content}\n`], name, { type: 'application/json' })
      const nav = navigator as Navigator & { canShare?: (data: ShareData) => boolean }
      if (typeof nav.share === 'function' && nav.canShare?.({ files: [file] })) {
        await nav.share({ files: [file], title: pageTexts().computer.save.shareTitle })
        return { ok: true }
      }
      const url = URL.createObjectURL(file)
      const link = document.createElement('a')
      link.href = url
      link.download = name
      link.click()
      URL.revokeObjectURL(url)
      return { ok: true }
    },
    exportMarkdown: async (defaultName, content) => {
      const blob = new Blob([content.endsWith('\n') ? content : `${content}\n`], { type: 'text/markdown' })
      const file = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = file
      link.download = `${
        (defaultName || 'risposta')
          .replace(/[^\p{L}\p{N}\s._-]+/gu, '')
          .trim()
          .slice(0, 60) || 'risposta'
      }.md`
      link.click()
      URL.revokeObjectURL(file)
      return { ok: true }
    },
    pickPython: async () => window.prompt(pageTexts().computer.save.pythonPrompt),
    openExternal: async (url) => {
      if (url.startsWith('http://') || url.startsWith('https://')) window.open(url, '_blank', 'noopener')
    },
    remoteInfo: async (): Promise<RemoteInfo> => ({ role: 'client', lanLink: null })
  }
  schedulePoll(0)
  return { ...operations, ...own } as unknown as LumeApi
}

/**
 * Says whether the stored computer still answers.
 *
 * @returns Always true in the desktop window.
 */
export async function serverReachable(): Promise<boolean> {
  if (window.lume?.kind !== 'remote') return true
  const base = localStorage.getItem(SERVER_KEY)
  if (!base) return false
  return isAlive(base)
}

/**
 * Stores the address of the computer and, in a browser, points `window.lume` to it.
 *
 * @param url Address that answered.
 */
export function rememberServer(url: string): void {
  localStorage.setItem(SERVER_KEY, url)
  // ! Same address: keep the client, rebuilding it would lose its place among the events.
  if (window.lume?.kind === 'remote' && current?.base === url.replace(/\/$/, '')) return
  window.lume = createRemoteApi(url)
}
